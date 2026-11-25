import fs from "fs/promises";
import path from "path";
import { NextRequest } from "next/server";
import { getBundlesRootDir, getMimeType, isValidRuntimeVersion } from "@/lib/mobile-updates";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const asset = request.nextUrl.searchParams.get("asset");
  const runtimeVersion = request.nextUrl.searchParams.get("runtimeVersion");
  const ext = request.nextUrl.searchParams.get("ext") ?? undefined;

  if (!asset || !runtimeVersion || !isValidRuntimeVersion(runtimeVersion)) {
    return Response.json({ error: "Invalid asset request" }, { status: 400 });
  }

  const bundleRoot = path.resolve(getBundlesRootDir(), runtimeVersion);
  const resolvedPath = path.resolve(bundleRoot, asset);

  if (!resolvedPath.startsWith(`${bundleRoot}${path.sep}`)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const fileBuffer = await fs.readFile(resolvedPath);
    return new Response(fileBuffer, {
      status: 200,
      headers: {
        "content-type": getMimeType(resolvedPath, ext),
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return Response.json({ error: "Asset not found" }, { status: 404 });
  }
}
