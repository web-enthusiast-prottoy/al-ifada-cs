import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export type SupportedPlatform = "android" | "ios";

interface ExportedAsset {
  path: string;
  ext: string;
}

interface ExportMetadata {
  version: number;
  bundler: string;
  fileMetadata: Partial<
    Record<
      SupportedPlatform,
      {
        bundle: string;
        assets: ExportedAsset[];
      }
    >
  >;
}

const MIME_TYPES: Record<string, string> = {
  ".hbc": "application/javascript",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

export function getBundlesRootDir(): string {
  return path.resolve(process.cwd(), "ota-bundles");
}

export function isValidRuntimeVersion(value: string): boolean {
  return /^[a-zA-Z0-9._-]+$/.test(value);
}

export function getMimeType(filePath: string, fallbackExt?: string): string {
  const ext = path.extname(filePath).toLowerCase() || (fallbackExt ? `.${fallbackExt.replace(/^\./, "")}` : "");
  return MIME_TYPES[ext] ?? "application/octet-stream";
}

function sha256ToUuid(input: Buffer | string): string {
  const hex = crypto.createHash("sha256").update(input).digest("hex");
  const bytes = hex.slice(0, 32).split("");
  bytes[12] = "4";
  bytes[16] = ["8", "9", "a", "b"][parseInt(bytes[16], 16) % 4];
  const str = bytes.join("");
  return `${str.slice(0, 8)}-${str.slice(8, 12)}-${str.slice(12, 16)}-${str.slice(16, 20)}-${str.slice(20, 32)}`;
}

async function hashFile(filePath: string): Promise<{ hash: string; key: string }> {
  const data = await fs.readFile(filePath);
  const hash = crypto.createHash("sha256").update(data).digest("base64url");
  // expo-updates looks up bundled Metro assets by their MD5 key (matching ota-bundles/assets/<md5>).
  const key = crypto.createHash("md5").update(data).digest("hex");
  return { hash, key };
}

export function buildMultipartResponse(
  parts: Array<{ name: string; body: unknown }>,
  status = 200
): Response {
  const boundary = `expo-updates-${crypto.randomBytes(12).toString("hex")}`;
  const chunks = parts.map(
    (part) =>
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="${part.name}"\r\n` +
      `Content-Type: application/json; charset=utf-8\r\n\r\n` +
      `${JSON.stringify(part.body)}\r\n`
  );
  const payload = `${chunks.join("")}--${boundary}--\r\n`;

  return new Response(payload, {
    status,
    headers: {
      "expo-protocol-version": "1",
      "expo-sfv-version": "0",
      "cache-control": "no-store, no-cache, must-revalidate, max-age=0",
      "cdn-cache-control": "no-store",
      "vercel-cdn-cache-control": "no-store",
      "content-type": `multipart/mixed; boundary=${boundary}`,
    },
  });
}

export async function buildUpdateManifest(params: {
  runtimeVersion: string;
  platform: SupportedPlatform;
  origin: string;
  currentUpdateId?: string | null;
}) {
  const { runtimeVersion, platform, origin, currentUpdateId } = params;

  if (!isValidRuntimeVersion(runtimeVersion)) {
    return { status: "none" as const };
  }

  const bundleDir = path.join(getBundlesRootDir(), runtimeVersion);
  const metadataPath = path.join(bundleDir, "metadata.json");

  let metadataRaw: string;
  let statMtime: Date;
  try {
    const [raw, stat] = await Promise.all([
      fs.readFile(metadataPath, "utf-8"),
      fs.stat(metadataPath),
    ]);
    metadataRaw = raw;
    statMtime = stat.mtime;
  } catch {
    return { status: "none" as const };
  }

  const metadata = JSON.parse(metadataRaw) as ExportMetadata;
  const platformMeta = metadata.fileMetadata?.[platform];
  if (!platformMeta?.bundle) {
    return { status: "none" as const };
  }

  // Prefer publish-meta.json createdAt because serverless deployments (e.g. Vercel)
  // reset file mtimes to 2018-10-20, which causes expo-updates to reject updates as older
  // than the embedded APK build.
  let createdAt = statMtime.toISOString();
  try {
    const publishMetaRaw = await fs.readFile(path.join(bundleDir, "publish-meta.json"), "utf-8");
    const publishMeta = JSON.parse(publishMetaRaw) as { createdAt?: string };
    if (publishMeta.createdAt && !Number.isNaN(Date.parse(publishMeta.createdAt))) {
      createdAt = new Date(publishMeta.createdAt).toISOString();
    }
  } catch {
    if (statMtime.getUTCFullYear() < 2024) {
      createdAt = new Date().toISOString();
    }
  }

  const updateId = sha256ToUuid(`${runtimeVersion}:${platform}:${metadataRaw}:${createdAt}`);
  if (currentUpdateId && currentUpdateId === updateId) {
    return { status: "up-to-date" as const, updateId };
  }

  let expoClient: Record<string, unknown> = {};
  try {
    const configRaw = await fs.readFile(path.join(bundleDir, "expoConfig.json"), "utf-8");
    expoClient = JSON.parse(configRaw) as Record<string, unknown>;
  } catch {
    // Optional metadata
  }

  const makeAssetUrl = (relPath: string, ext?: string) => {
    const query = new URLSearchParams({
      asset: relPath,
      runtimeVersion,
      platform,
    });
    if (ext) {
      query.set("ext", ext);
    }
    return `${origin}/api/v1/mobile-updates/assets?${query.toString()}`;
  };

  const launchAssetPath = path.join(bundleDir, platformMeta.bundle);
  const launchHashes = await hashFile(launchAssetPath);

  const assets = await Promise.all(
    (platformMeta.assets ?? []).map(async (asset) => {
      const fullPath = path.join(bundleDir, asset.path);
      const { hash, key } = await hashFile(fullPath);
      const fileExt = asset.ext.startsWith(".") ? asset.ext : `.${asset.ext}`;
      return {
        hash,
        key,
        contentType: getMimeType(fullPath, asset.ext),
        fileExtension: fileExt,
        url: makeAssetUrl(asset.path, asset.ext),
      };
    })
  );

  return {
    status: "update" as const,
    manifest: {
      id: updateId,
      createdAt,
      runtimeVersion,
      launchAsset: {
        hash: launchHashes.hash,
        key: launchHashes.key,
        contentType: "application/javascript",
        url: makeAssetUrl(platformMeta.bundle, "hbc"),
      },
      assets,
      metadata: {},
      extra: {
        expoClient,
      },
    },
  };
}
