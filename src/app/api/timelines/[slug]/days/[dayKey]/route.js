import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Media from "@/models/Media";
import { getCurrentUser, unauthorized, getTimelineAndMembership, checkPermission } from "@/lib/auth/guards";
import { signMediaToken } from "@/lib/auth/mediaToken";
import { serializeMedia } from "@/lib/media/serialize";

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug, dayKey } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("viewTimeline", membership);
  if (permError) return permError;

  const items = await Media.find({
    timelineId: timeline._id,
    dayKey,
    deletedAt: null,
    processingStatus: { $in: ["ready", "pending", "processing", "failed"] },
  }).sort({ captureDate: 1 });

  return NextResponse.json({
    media: items.map((item) =>
      serializeMedia(item, signMediaToken({ mediaId: item._id, timelineId: timeline._id, userId: user._id }))
    ),
  });
}
