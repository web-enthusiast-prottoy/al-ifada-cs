import { NextRequest } from "next/server";
import {
  buildMultipartResponse,
  buildUpdateManifest,
  type SupportedPlatform,
} from "@/lib/mobile-updates";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const platformHeader = request.headers.get("expo-platform") ?? request.nextUrl.searchParams.get("platform");
  const runtimeVersion =
    request.headers.get("expo-runtime-version") ?? request.nextUrl.searchParams.get("runtimeVersion");
  const currentUpdateId = request.headers.get("expo-current-update-id");

  if (platformHeader !== "android" && platformHeader !== "ios") {
    return Response.json({ error: "Invalid or missing expo-platform header" }, { status: 400 });
  }

  if (!runtimeVersion) {
    return Response.json({ error: "Missing expo-runtime-version header" }, { status: 400 });
  }

  const platform: SupportedPlatform = platformHeader;
  const origin = request.nextUrl.origin;

  const result = await buildUpdateManifest({
    runtimeVersion,
    platform,
    origin,
    currentUpdateId,
  });

  if (result.status !== "update") {
    return buildMultipartResponse([{ name: "directive", body: { type: "noUpdateAvailable" } }]);
  }

  return buildMultipartResponse([
    { name: "manifest", body: result.manifest },
    { name: "extensions", body: { assetRequestHeaders: {} } },
  ]);
}
