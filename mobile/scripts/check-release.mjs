import assert from "node:assert/strict";
import { generateKeyPairSync, verify } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import appConfig from "../app.config.ts";
import {
  acceptsUpdateSignature,
  buildMultipartResponse,
  getPublishedUpdate,
  mobileUpdateSignatureAlgorithm,
  readUpdateRelease,
} from "../../src/lib/mobile-updates.ts";
import { prepareMobileUpdate } from "./publish-ota.mjs";

const mobileDir = path.resolve(import.meta.dirname, "..");
const projectConfig = JSON.parse(await fs.readFile(path.join(mobileDir, "app.json"), "utf8")).expo;
const config = () => appConfig({ config: projectConfig, projectRoot: mobileDir });
const keys = [
  "ACS_MOBILE_RELEASE", "EAS_BUILD_PROFILE", "EXPO_PUBLIC_API_URL", "ACS_MOBILE_OTA_CERTIFICATE",
  "ACS_MOBILE_OTA_KEY_ID", "ACS_MOBILE_OTA_PROFILE", "ACS_MOBILE_OTA_ORIGIN",
];
const savedEnv = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
const previousCwd = process.cwd();
const temp = await fs.mkdtemp(path.join(os.tmpdir(), "acs-update-test-"));

try {
  for (const key of keys) delete process.env[key];
  assert.equal(config().updates.enabled, false);

  process.env.ACS_MOBILE_RELEASE = "preview";
  assert.throws(config, /EXPO_PUBLIC_API_URL/);
  process.env.EXPO_PUBLIC_API_URL = "https://staging.example.test";
  const preview = config();
  assert.equal(preview.updates.url, "https://staging.example.test/api/v1/mobile-updates/manifest");
  assert.equal(preview.android.package, `${projectConfig.android.package}.preview`);
  assert.equal(preview.ios.bundleIdentifier, `${projectConfig.ios.bundleIdentifier}.preview`);
  assert.equal(preview.runtimeVersion, `${projectConfig.runtimeVersion}-preview`);

  process.env.ACS_MOBILE_RELEASE = "production";
  process.env.EXPO_PUBLIC_API_URL = "https://acs.example.test";
  assert.equal(config().updates.enabled, false);
  assert.notEqual(config().runtimeVersion, preview.runtimeVersion);
  process.env.ACS_MOBILE_OTA_KEY_ID = "test-key";
  assert.throws(config, /certificate/i);
  const certificatePath = path.join(temp, "test-certificate.pem");
  await fs.writeFile(certificatePath, "fixture for config path validation");
  process.env.ACS_MOBILE_OTA_CERTIFICATE = certificatePath;
  assert.equal(config().updates.codeSigningMetadata.keyid, "test-key");

  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const settings = { runtimeVersion: projectConfig.runtimeVersion, profile: "production", origin: process.env.EXPO_PUBLIC_API_URL, expoConfig: config() };
  const signing = { keyId: "test-key", privateKey };
  const bundlesDir = path.join(temp, "ota-bundles");
  const runtimeDir = path.join(bundlesDir, settings.runtimeVersion);
  const assetPath = "assets/0123456789abcdef0123456789abcdef";
  const platforms = ["android", "ios"];

  function exportFixture(contents) {
    return async (bundleDir) => {
      const fileMetadata = {};
      await fs.mkdir(path.join(bundleDir, "assets"), { recursive: true });
      await fs.writeFile(path.join(bundleDir, assetPath), contents);
      for (const platform of platforms) {
        const launchAsset = `_expo/static/js/${platform}/entry-fixture.hbc`;
        await fs.mkdir(path.dirname(path.join(bundleDir, launchAsset)), { recursive: true });
        await fs.writeFile(path.join(bundleDir, launchAsset), `${platform} ${contents}`);
        fileMetadata[platform] = { bundle: launchAsset, assets: [{ path: assetPath, ext: "png" }] };
      }
      await fs.writeFile(path.join(bundleDir, "metadata.json"), JSON.stringify({ fileMetadata }));
    };
  }

  await assert.rejects(prepareMobileUpdate({ bundlesDir, settings, signing: {} }), /missing production signature/);
  const original = await prepareMobileUpdate({ bundlesDir, settings, signing, exportBundle: exportFixture("version one") });
  const newer = await prepareMobileUpdate({ bundlesDir, settings, signing, exportBundle: exportFixture("version two") });
  const rolledBack = await prepareMobileUpdate({ bundlesDir, settings, signing, rollback: original.releaseId });
  const originalRelease = await readUpdateRelease(runtimeDir, original.releaseId);
  const rollbackRelease = await readUpdateRelease(runtimeDir, rolledBack.releaseId);
  assert.ok(Date.parse(rolledBack.createdAt) > Date.parse(newer.createdAt));
  assert.equal(rollbackRelease.assetReleaseId, original.releaseId);
  assert.equal(await fs.readFile(path.join(runtimeDir, "releases", newer.releaseId, "bundle", assetPath), "utf8"), "version two");

  for (const platform of platforms) {
    const part = rollbackRelease.manifests[platform];
    const before = JSON.parse(originalRelease.manifests[platform].bodyJson);
    const after = JSON.parse(part.bodyJson);
    assert.notEqual(after.id, before.id);
    assert.deepEqual(after.assets, before.assets);
    assert.equal(verify("sha256", Buffer.from(part.bodyJson), publicKey, Buffer.from(part.signature, "base64")), true);
    const header = `sig="${part.signature}", keyid="test-key", alg="${mobileUpdateSignatureAlgorithm}"`;
    const multipart = await buildMultipartResponse([{ name: "manifest", bodyJson: part.bodyJson, signature: header }]).text();
    assert.ok(multipart.includes(`expo-signature: ${header}\r\n\r\n${part.bodyJson}\r\n`));
  }
  assert.equal(acceptsUpdateSignature('sig, keyid="test-key", alg="rsa-v1_5-sha256"', "test-key"), true);
  assert.equal(acceptsUpdateSignature('sig, keyid="second-key", alg="rsa-v1_5-sha256"', "test-key"), false);

  process.chdir(temp);
  process.env.ACS_MOBILE_OTA_PROFILE = "production";
  process.env.ACS_MOBILE_OTA_ORIGIN = settings.origin;
  assert.equal((await getPublishedUpdate(settings.runtimeVersion)).assetReleaseId, original.releaseId);
  process.env.ACS_MOBILE_OTA_PROFILE = "preview";
  assert.equal(await getPublishedUpdate(settings.runtimeVersion), null);
  console.log("Preview isolation, production signature, immutable assets, and signed rollback passed.");
} finally {
  process.chdir(previousCwd);
  for (const key of keys) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
  await fs.rm(temp, { recursive: true, force: true });
}
