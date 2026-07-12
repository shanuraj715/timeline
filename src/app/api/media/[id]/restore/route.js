import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Media from "@/models/Media";
import Membership from "@/models/Membership";
import { badRequest, serverError } from "@/lib/apiError";
import { getCurrentUser, unauthorized, notFound, checkPermission, clientIp } from "@/lib/auth/guards";
import { syncDaySummary } from "@/lib/media/daySummary";
import { logActivity } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";

export async function POST(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { id } = await params;
  await connectDB();

  const media = await Media.findOne({ _id: id, deletedAt: { $ne: null } });
  if (!media) return notFound("Media not found in trash");

  const membership = await Membership.findOne({ timelineId: media.timelineId, userId: user._id, status: "active" });
  if (!membership) return unauthorized("You don't have access to this timeline");
  const permError = checkPermission("restoreMedia", membership);
  if (permError) return permError;

  try {
    media.deletedAt = null;
    await media.save();
    if (media.processingStatus === "ready") await syncDaySummary(media.timelineId, media.dayKey);

    await logActivity({
      userId: user._id,
      timelineId: media.timelineId,
      action: "media_restored",
      targetType: "media",
      targetId: media._id,
      ip: await clientIp(),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Failed to restore media");
  }
}
