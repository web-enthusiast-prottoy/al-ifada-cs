import { execFileSync } from "node:child_process";
import { createPrivateKey, createPublicKey, randomUUID, sign, verify, X509Certificate } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import {
  buildUpdateManifest,
  isUpdateReleaseId,
  isValidRuntimeVersion,
  legacyMobileRuntimes,
  readUpdateRelease,
} from "../../src/lib/mobile-updates.ts";

const mobileDir = path.resolve(import.meta.dirname, "..");
const expoCli = path.join(mobileDir, "node_modules", "expo", "bin", "cli");
const platforms = ["android", "ios"];

function getReleaseSettings() {
  const profile = process.env.ACS_MOBILE_RELEASE;
  if (profile !== "preview" && profile !== "production") {
    throw new Error("Set ACS_MOBILE_RELEASE to preview or production.");
  }
  const origin = URL.parse(process.env.EXPO_PUBLIC_API_URL ?? "")?.origin;
  const expoConfig = JSON.parse(execFileSync(process.execPath, [expoCli, "config", "--json", "--type", "public"], {
    cwd: mobileDir,
    encoding: "utf8",
  }));
  if (!origin || !expoConfig.updates?.enabled || expoConfig.updates.url !== `${origin}/api/v1/mobile-updates/manifest`) {
    throw new Error("The selected build profile is not configured for OTA updates.");
  }
  return { profile, origin, runtimeVersion: expoConfig.runtimeVersion, expoConfig };
}

async function getSigningKey(profile) {
  const certificateFile = process.env.ACS_MOBILE_OTA_CERTIFICATE;
  const keyId = process.env.ACS_MOBILE_OTA_KEY_ID;
  const keyFile = process.env.ACS_MOBILE_OTA_PRIVATE_KEY_FILE;
  if (profile === "preview" && !certificateFile && !keyId && !keyFile) return {};

  if (!certificateFile || !keyFile || !keyId || !/^[a-zA-Z0-9_-]{1,64}$/.test(keyId)) {
    throw new Error("Set the OTA public certificate, key ID, and private key file before preparing a signed release.");
  }
  const [certificatePem, privateKeyPem] = await Promise.all([
    fs.readFile(path.resolve(mobileDir, certificateFile)),
    fs.readFile(path.resolve(mobileDir, keyFile)),
  ]);
  const certificate = new X509Certificate(certificatePem);
  const privateKey = createPrivateKey(privateKeyPem);
  if (!certificate.checkPrivateKey(privateKey) || certificate.validFromDate > new Date()
    || certificate.validToDate <= new Date() || privateKey.asymmetricKeyType !== "rsa"
    || privateKey.asymmetricKeyDetails.modulusLength < 2048 || !certificate.keyUsage?.includes("1.3.6.1.5.5.7.3.3")) {
    throw new Error("The signing key and valid RSA code-signing certificate must match.");
  }
  return { keyId, privateKey };
}

async function readActiveRelease(runtimeDir) {
  let active;
  try {
    active = JSON.parse(await fs.readFile(path.join(runtimeDir, "active.json"), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
  return readUpdateRelease(runtimeDir, active.releaseId);
}

function compareArchivedAssets(archived, candidate) {
  const original = JSON.parse(archived.bodyJson);
  const assets = (manifest) => [manifest.launchAsset, ...manifest.assets].map(({ url, hash }) => [url, hash]);
  if (JSON.stringify(assets(original)) !== JSON.stringify(assets(candidate))) {
    throw new Error("The archived bundle assets changed. Restore the original release files before rolling back.");
  }
}

export async function prepareMobileUpdate({ bundlesDir, settings, signing, exportBundle, rollback }) {
  const { runtimeVersion, profile, origin, expoConfig } = settings;
  const { keyId, privateKey } = signing;
  const releaseOrigin = URL.parse(origin);
  if (!runtimeVersion || !isValidRuntimeVersion(runtimeVersion) || legacyMobileRuntimes.has(runtimeVersion)
    || (profile !== "preview" && profile !== "production") || !releaseOrigin || releaseOrigin.protocol !== "https:"
    || releaseOrigin.origin !== origin || (profile === "preview") !== runtimeVersion.endsWith("-preview")
    || Boolean(keyId) !== Boolean(privateKey) || (profile === "production" && !keyId)) {
    throw new Error("Invalid OTA release identity or missing production signature.");
  }
  if (rollback !== undefined && !isUpdateReleaseId(rollback)) throw new Error("Provide a valid archived release ID.");

  const releaseId = randomUUID();
  const runtimeDir = path.join(bundlesDir, runtimeVersion);
  const releasesDir = path.join(runtimeDir, "releases");
  const stagingDir = path.join(runtimeDir, `.pending-${releaseId}`);
  const activeTemp = path.join(runtimeDir, `.active-${releaseId}.json`);
  await fs.mkdir(releasesDir, { recursive: true });
  const lockDir = path.join(runtimeDir, ".publication-lock");
  await fs.mkdir(lockDir);
  try {
    const active = await readActiveRelease(runtimeDir);
    const archived = rollback && await readUpdateRelease(runtimeDir, rollback);
    const publicKey = privateKey && createPublicKey(privateKey);
    for (const release of [active, archived]) {
      if (!release) continue;
      if (release.keyId !== keyId || release.origin !== origin || release.profile !== profile
        || release.runtimeVersion !== runtimeVersion || !isUpdateReleaseId(release.assetReleaseId)) {
        throw new Error("Changing the signing key, origin or environment requires a new native runtime.");
      }
      if (publicKey && !platforms.every((platform) => {
        const part = release.manifests[platform];
        return part?.signature && verify("sha256", Buffer.from(part.bodyJson), publicKey, Buffer.from(part.signature, "base64"));
      })) throw new Error("The archived manifests do not match the configured signing key.");
    }

    const activeTime = active ? Date.parse(active.createdAt) : 0;
    const archivedTime = archived ? Date.parse(archived.createdAt) : 0;
    const createdAt = new Date(Math.max(Date.now(), activeTime + 1, archivedTime + 1)).toISOString();
    const assetReleaseId = archived ? archived.assetReleaseId : releaseId;
    const bundleDir = archived
      ? path.join(releasesDir, assetReleaseId, "bundle")
      : path.join(stagingDir, "bundle");

    await fs.mkdir(stagingDir);
    if (!archived) {
      await exportBundle(bundleDir);
      await fs.writeFile(path.join(bundleDir, "expoConfig.json"), JSON.stringify(expoConfig));
    }

    const manifests = Object.fromEntries(await Promise.all(platforms.map(async (platform) => {
      const result = await buildUpdateManifest({
        runtimeVersion, platform, origin, bundleDir, releaseId: assetReleaseId, publishedAt: createdAt,
      });
      if (result.status !== "update") throw new Error(`Missing ${platform} bundle metadata.`);
      if (archived) compareArchivedAssets(archived.manifests[platform], result.manifest);
      const bodyJson = JSON.stringify(result.manifest);
      const signature = privateKey ? sign("sha256", Buffer.from(bodyJson, "utf8"), privateKey).toString("base64") : undefined;
      return [platform, { bodyJson, signature }];
    })));

    const publication = { runtimeVersion, profile, origin, assetReleaseId, createdAt, keyId, manifests };
    await fs.writeFile(path.join(stagingDir, "release.json"), JSON.stringify(publication));
    await fs.rename(stagingDir, path.join(releasesDir, releaseId));
    await fs.writeFile(activeTemp, JSON.stringify({ releaseId }));
    await fs.rename(activeTemp, path.join(runtimeDir, "active.json"));
    return { releaseId, runtimeVersion, createdAt };
  } finally {
    await fs.rm(lockDir, { recursive: true, force: true });
    await fs.rm(stagingDir, { recursive: true, force: true });
    await fs.rm(activeTemp, { force: true });
  }
}

async function main() {
  const { values } = parseArgs({ options: { rollback: { type: "string" } } });
  const settings = getReleaseSettings();
  const signing = await getSigningKey(settings.profile);
  const update = await prepareMobileUpdate({
    bundlesDir: path.resolve(mobileDir, "..", "ota-bundles"),
    settings,
    signing,
    rollback: values.rollback,
    exportBundle(bundleDir) {
      execFileSync(process.execPath, [expoCli, "export", "-p", "android", "-p", "ios", "--output-dir", bundleDir], {
        cwd: mobileDir,
        stdio: "inherit",
      });
    },
  });
  console.log(`Prepared ${settings.profile} OTA release ${update.releaseId} for runtime ${update.runtimeVersion}.`);
}

if (import.meta.main) await main();
