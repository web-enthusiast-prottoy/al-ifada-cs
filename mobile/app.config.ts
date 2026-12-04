/// <reference types="node" />

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config, projectRoot }: ConfigContext): ExpoConfig => {
  const profile = process.env.ACS_MOBILE_RELEASE ?? process.env.EAS_BUILD_PROFILE ?? "development";
  if (!["development", "preview", "production"].includes(profile)) {
    throw new Error("ACS_MOBILE_RELEASE must be development, preview, or production.");
  }
  if (process.env.EAS_BUILD_PROFILE && process.env.EAS_BUILD_PROFILE !== profile) {
    throw new Error("ACS_MOBILE_RELEASE must match the EAS build profile.");
  }

  const preview = profile === "preview";
  const released = profile !== "development";
  const name = config.name ?? "Al-Ifada ACS";
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  const origin = URL.parse(apiUrl ?? "");
  if (released && (!apiUrl || apiUrl !== apiUrl.trim() || !origin || origin.protocol !== "https:"
    || origin.pathname !== "/" || origin.username || origin.password || origin.search || origin.hash)) {
    throw new Error(`Set EXPO_PUBLIC_API_URL to the HTTPS origin for the ${profile} environment.`);
  }

  const certificate = process.env.ACS_MOBILE_OTA_CERTIFICATE;
  const keyId = process.env.ACS_MOBILE_OTA_KEY_ID;
  if (released && (certificate || keyId) && (!certificate || !keyId
    || !/^[a-zA-Z0-9_-]{1,64}$/.test(keyId) || !existsSync(resolve(projectRoot, certificate)))) {
    throw new Error("Provide the public ACS_MOBILE_OTA_CERTIFICATE file and a valid ACS_MOBILE_OTA_KEY_ID.");
  }
  const signing = released && certificate && keyId
    ? { codeSigningCertificate: certificate, codeSigningMetadata: { keyid: keyId, alg: "rsa-v1_5-sha256" as const } }
    : undefined;
  const otaEnabled = preview || (profile === "production" && Boolean(signing));
  const productionRuntime = config.runtimeVersion;
  if (typeof productionRuntime !== "string") {
    throw new Error("Set an explicit native runtime version in app.json.");
  }

  return {
    ...config,
    name: preview ? `${name} Preview` : name,
    slug: config.slug ?? "al-ifada",
    scheme: preview ? "acs-preview" : config.scheme,
    runtimeVersion: preview ? `${productionRuntime}-preview` : productionRuntime,
    android: preview && config.android?.package ? { ...config.android, package: `${config.android.package}.preview` } : config.android,
    ios: preview && config.ios?.bundleIdentifier ? { ...config.ios, bundleIdentifier: `${config.ios.bundleIdentifier}.preview` } : config.ios,
    updates: {
      ...config.updates,
      enabled: otaEnabled,
      ...(otaEnabled && origin ? { url: `${origin.origin}/api/v1/mobile-updates/manifest` } : {}),
      ...signing,
    },
  };
};
