import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Media from "@/models/Media";
import { getCurrentUser, unauthorized, getTimelineAndMembership, checkPermission } from "@/lib/auth/guards";
import { signMediaToken } from "@/lib/auth/mediaToken";
import { serializeMedia } from "@/lib/media/serialize";

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("uploadMedia", membership); // editor+ manage trash
  if (permError) return permError;

  const { searchParams } = new URL(request.url);
  const limit = Math.min(Number(searchParams.get("limit")) || 60, 100);
  const page = Math.max(Number(searchParams.get("page")) || 1, 1);
  const query = { timelineId: timeline._id, deletedAt: { $ne: null } };

  const [items, total] = await Promise.all([
    Media.find(query)
      .sort({ deletedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Media.countDocuments(query),
  ]);

  return NextResponse.json({
    media: items.map((item) =>
      serializeMedia(item, signMediaToken({ mediaId: item._id, timelineId: timeline._id, userId: user._id }))
    ),
    page,
    pageCount: Math.max(Math.ceil(total / limit), 1),
    total,
  });
}
