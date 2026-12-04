import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { NextRequest } from "next/server";
import {
  getBundlesRootDir,
  getMimeType,
  isConfiguredMobileRuntime,
  isUpdateAssetPath,
  isUpdateReleaseId,
  isValidRuntimeVersion,
  legacyMobileRuntimes,
} from "@/lib/mobile-updates";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const asset = request.nextUrl.searchParams.get("asset");
  const runtimeVersion = request.nextUrl.searchParams.get("runtimeVersion");
  const release = request.nextUrl.searchParams.get("release");
  const ext = request.nextUrl.searchParams.get("ext") ?? undefined;

  if (!asset || !isUpdateAssetPath(asset) || !runtimeVersion || !isValidRuntimeVersion(runtimeVersion)
    || (release && !isUpdateReleaseId(release))) {
    return Response.json({ error: "Invalid asset request" }, { status: 400 });
  }

  const legacy = !release && legacyMobileRuntimes.has(runtimeVersion) && process.env.ACS_MOBILE_OTA_PROFILE !== "preview";
  if (!legacy && (!release || !isConfiguredMobileRuntime(runtimeVersion))) {
    return Response.json({ error: "Asset not found" }, { status: 404 });
  }
  const runtimeDir = path.resolve(getBundlesRootDir(), runtimeVersion);
  const bundleDir = release ? path.join(runtimeDir, "releases", release, "bundle") : runtimeDir;

  try {
    const file = await fs.open(path.join(bundleDir, asset), "r");
    const stream = Readable.toWeb(file.createReadStream()) as ReadableStream<Uint8Array<ArrayBuffer>>;
    return new Response(stream, {
      headers: {
        "content-type": getMimeType(asset, ext),
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return Response.json({ error: "Asset not found" }, { status: 404 });
  }
}
