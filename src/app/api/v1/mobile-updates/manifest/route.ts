import { NextRequest } from "next/server";
import {
  acceptsUpdateSignature,
  buildMultipartResponse,
  buildUpdateManifest,
  getPublishedUpdate,
  isValidRuntimeVersion,
  legacyMobileRuntimes,
  mobileUpdateSignatureAlgorithm,
  noMobileUpdate,
} from "@/lib/mobile-updates";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const platform = request.headers.get("expo-platform") ?? request.nextUrl.searchParams.get("platform");
  const runtimeVersion = request.headers.get("expo-runtime-version") ?? request.nextUrl.searchParams.get("runtimeVersion");
  const currentUpdateId = request.headers.get("expo-current-update-id");
  const expectedSignature = request.headers.get("expo-expect-signature");

  if ((platform !== "android" && platform !== "ios") || !runtimeVersion || !isValidRuntimeVersion(runtimeVersion)) {
    return Response.json({ error: "Invalid Expo platform or runtime version" }, { status: 400 });
  }

  try {
    if (legacyMobileRuntimes.has(runtimeVersion)) {
      if (expectedSignature || process.env.ACS_MOBILE_OTA_PROFILE === "preview") return noMobileUpdate();
      const result = await buildUpdateManifest({ runtimeVersion, platform, origin: request.nextUrl.origin, currentUpdateId });
      if (result.status !== "update") {
        return buildMultipartResponse([{ name: "directive", body: { type: "noUpdateAvailable" } }]);
      }
      return buildMultipartResponse([
        { name: "manifest", body: result.manifest },
        { name: "extensions", body: { assetRequestHeaders: {} } },
      ]);
    }

    const release = await getPublishedUpdate(runtimeVersion);
    if (!release) return noMobileUpdate();
    const part = release.manifests[platform];
    if (!part || (release.profile === "production" && (!release.keyId || !part.signature))) {
      throw new Error("Published mobile release is incomplete.");
    }

    if (release.keyId ? !acceptsUpdateSignature(expectedSignature, release.keyId) : Boolean(expectedSignature)) {
      return Response.json({ error: "Incompatible Expo signing request" }, { status: 406 });
    }

    const update = JSON.parse(part.bodyJson) as { id: string; runtimeVersion: string };
    if (update.runtimeVersion !== runtimeVersion) throw new Error("Manifest runtime does not match publication.");
    if (currentUpdateId === update.id) return noMobileUpdate();

    if (release.keyId && (!/^[a-zA-Z0-9_-]{1,64}$/.test(release.keyId)
      || !part.signature || !/^[a-zA-Z0-9+/]+={0,2}$/.test(part.signature))) {
      throw new Error("Invalid published update signature.");
    }
    const signature = release.keyId
      ? `sig="${part.signature}", keyid="${release.keyId}", alg="${mobileUpdateSignatureAlgorithm}"`
      : undefined;
    return buildMultipartResponse([
      { name: "manifest", bodyJson: part.bodyJson, signature },
      { name: "extensions", body: { assetRequestHeaders: {} } },
    ]);
  } catch {
    return Response.json({ error: "Mobile update is temporarily unavailable" }, {
      status: 503,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}
