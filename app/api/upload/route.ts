import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import os from "os";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { hasTrustedOrigin } from "@/lib/request-security";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/** Extract the Cloudinary public_id from a Cloudinary URL */
function extractPublicId(url: string): string | null {
  // Cloudinary URL format: https://res.cloudinary.com/CLOUD_NAME/raw/upload/v1234567/FOLDER/FILENAME
  // The URL includes the file extension, but the public_id does NOT include it
  const match = url.match(/\/v\d+\/(.+?)(?:\.[^/.]+)?$/);
  return match ? match[1] : null;
}

export async function POST(req: NextRequest) {
  if (!hasTrustedOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const session = await auth();
  if (!session || (session.user as any).role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const folder = (formData.get("folder") as string) || "mardi-treks";

    if (!file) {
      return NextResponse.json({ error: "No file" }, { status: 400 });
    }
    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: "File exceeds the 15 MB limit" }, { status: 413 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    let result: any = null;
    let url = "";
    let publicId = "";
    try {
      const tmpDir = path.join(os.tmpdir(), "mardi-uploads");
      await mkdir(tmpDir, { recursive: true });
      // file.name is attacker-controlled (it is whatever the multipart part
      // claims), so joining it straight onto tmpDir let a crafted name like
      // "../../x" escape the directory and write elsewhere on disk. Keep only
      // the basename, strip anything outside a safe charset, and prefix a
      // random component so concurrent uploads can't clobber each other.
      const safeName =
        path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "upload";
      const tmpPath = path.join(tmpDir, `${randomUUID()}-${safeName}`);
      await writeFile(tmpPath, buffer);
      result = await cloudinary.uploader.upload(tmpPath, {
        folder,
        resource_type: "auto",
      });
      try { await import("fs/promises").then((f) => f.unlink(tmpPath)); } catch {}
      url = result.secure_url;
      publicId = result.public_id;
    } catch (cloudErr: any) {
      console.error("Cloudinary upload error:", cloudErr);
    }

    return NextResponse.json({
      publicId,
      url,
      width: result?.width,
      height: result?.height,
    });
  } catch (err: any) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: err.message || "Upload failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!hasTrustedOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const session = await auth();
  if (!session || (session.user as any).role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    let publicId = searchParams.get("publicId");

    // If no direct publicId, try extracting from the URL
    if (!publicId) {
      const url = searchParams.get("url");
      if (!url) {
        return NextResponse.json({ error: "Missing 'publicId' or 'url' query param" }, { status: 400 });
      }
      publicId = extractPublicId(url);
    }

    if (!publicId) {
      return NextResponse.json({ error: "Could not determine public ID" }, { status: 400 });
    }

    // Try raw first (for KML/GeoJSON), fall back to image
    let deleted = false;
    for (const resourceType of ["raw", "image"] as const) {
      try {
        const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
        if (result.result === "ok" || result.result === "not found") {
          deleted = true;
          console.log(`Deleted Cloudinary file (${resourceType}): ${publicId} → ${result.result}`);
          break;
        }
      } catch {}
    }

    return NextResponse.json({ success: deleted });
  } catch (err: any) {
    console.error("Delete error:", err);
    return NextResponse.json({ error: err.message || "Delete failed" }, { status: 500 });
  }
}
