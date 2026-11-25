import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const apiBase = (process.env.EXPO_PUBLIC_API_URL || "https://al-ifada-cs.vercel.app").replace(/\/+$/, "");

  return {
    ...config,
    name: config.name ?? "Al-Ifada ACS",
    slug: config.slug ?? "acs-member",
    updates: {
      ...config.updates,
      enabled: true,
      checkAutomatically: "ON_LOAD",
      fallbackToCacheTimeout: 0,
      url: `${apiBase}/api/v1/mobile-updates/manifest`,
    },
  };
};
