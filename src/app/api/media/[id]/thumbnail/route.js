import { Readable } from "stream";
import { connectDB } from "@/lib/db/connect";
import { authorizeMediaAccess } from "@/lib/auth/mediaAccess";
import { storage } from "@/lib/storage";
import { notFound, unauthorized } from "@/lib/auth/guards";

export async function GET(request, { params }) {
  await connectDB();
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  const auth = await authorizeMediaAccess(id, token);
  if (!auth) return unauthorized("You don't have access to this file");

  const { media } = auth;
  if (!media.thumbnailKey) return notFound("Thumbnail not ready yet");

  try {
    const { stream, size } = await storage.createReadStream(media.thumbnailKey, null);
    const webStream = Readable.toWeb(stream);

    return new Response(webStream, {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, max-age=604800, immutable",
        "Content-Length": String(size),
      },
    });
  } catch (err) {
    console.error("Failed to stream thumbnail:", err);
    return notFound("Thumbnail not found in storage");
  }
}
