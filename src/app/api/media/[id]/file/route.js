import { Readable } from "stream";
import { connectDB } from "@/lib/db/connect";
import { authorizeMediaAccess } from "@/lib/auth/mediaAccess";
import { storage } from "@/lib/storage";
import { notFound, unauthorized } from "@/lib/auth/guards";

function parseRange(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match) return null;

  const [, startStr, endStr] = match;
  let start = startStr ? parseInt(startStr, 10) : size - parseInt(endStr, 10);
  let end = endStr && startStr ? parseInt(endStr, 10) : size - 1;
  if (Number.isNaN(start) || Number.isNaN(end) || start > end || start < 0) return null;

  return { start, end: Math.min(end, size - 1) };
}

export async function GET(request, { params }) {
  await connectDB();
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  const variant = searchParams.get("variant") === "preview" ? "preview" : "original";

  const auth = await authorizeMediaAccess(id, token);
  if (!auth) return unauthorized("You don't have access to this file");

  const { media } = auth;
  const storageKey = variant === "preview" && media.previewKey ? media.previewKey : media.storageKey;
  const contentType = variant === "preview" ? "image/webp" : media.mimeType;

  if (!(await storage.exists(storageKey))) return notFound("File not found in storage");

  const rangeHeader = request.headers.get("range");

  try {
    const { size: totalSize } = await storage.stat(storageKey);
    const range = parseRange(rangeHeader, totalSize);

    const { stream, size, start, end } = await storage.createReadStream(storageKey, range);
    const webStream = Readable.toWeb(stream);

    const headers = {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=86400, must-revalidate",
      "Content-Disposition": `inline; filename="${encodeURIComponent(media.originalFilename || media._id.toString())}"`,
      "Content-Length": String(end - start + 1),
    };

    if (range) {
      headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
      return new Response(webStream, { status: 206, headers });
    }

    return new Response(webStream, { status: 200, headers });
  } catch (err) {
    console.error("Failed to stream media file:", err);
    return notFound("File not found in storage");
  }
}
