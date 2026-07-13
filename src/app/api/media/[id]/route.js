import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Media from "@/models/Media";
import Membership from "@/models/Membership";
import { updateMediaSchema } from "@/lib/validation/media";
import { parseJson, badRequest, serverError } from "@/lib/apiError";
import { getCurrentUser, unauthorized, notFound, checkPermission, clientIp } from "@/lib/auth/guards";
import { authorizeMediaAccess } from "@/lib/auth/mediaAccess";
import { dayKeyFor } from "@/lib/media/dayKey";
import { syncDaySummary } from "@/lib/media/daySummary";
import { signMediaToken } from "@/lib/auth/mediaToken";
import { serializeMedia } from "@/lib/media/serialize";
import { logActivity } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";
import { storage } from "@/lib/storage";

export async function GET(request, { params }) {
  await connectDB();
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const auth = await authorizeMediaAccess(id, null);
  if (!auth) return notFound("Media not found");

  const token = signMediaToken({ mediaId: auth.media._id, timelineId: auth.media.timelineId, userId: user._id });
  return NextResponse.json({ media: serializeMedia(auth.media, token) });
}

export async function PATCH(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { id } = await params;
  await connectDB();

  const media = await Media.findOne({ _id: id, deletedAt: null });
  if (!media) return notFound("Media not found");

  const membership = await Membership.findOne({ timelineId: media.timelineId, userId: user._id, status: "active" });
  if (!membership) return unauthorized("You don't have access to this timeline");
  const permError = checkPermission("editMediaMetadata", membership);
  if (permError) return permError;

  const { data, error } = await parseJson(request, updateMediaSchema);
  if (error) return error;

  try {
    const previousDayKey = media.dayKey;

    if (data.title !== undefined) media.title = data.title;
    if (data.description !== undefined) media.description = data.description;
    if (data.favorite !== undefined) media.favorite = data.favorite;
    if (data.tags !== undefined) media.tags = data.tags;
    if (data.people !== undefined) media.people = data.people;
    if (data.location !== undefined) Object.assign(media.location, data.location);
    if (data.captureDate !== undefined) {
      media.captureDate = data.captureDate;
      media.captureDateSource = "manual";
      media.dayKey = dayKeyFor(data.captureDate);
    }

    await media.save();

    if (media.processingStatus === "ready") {
      await syncDaySummary(media.timelineId, media.dayKey);
      if (previousDayKey !== media.dayKey) await syncDaySummary(media.timelineId, previousDayKey);
    }

    await logActivity({
      userId: user._id,
      timelineId: media.timelineId,
      action: "media_updated",
      targetType: "media",
      targetId: media._id,
      ip: await clientIp(),
    });

    const token = signMediaToken({ mediaId: media._id, timelineId: media.timelineId, userId: user._id });
    return NextResponse.json({ media: serializeMedia(media, token) });
  } catch (err) {
    return serverError(err, "Failed to update media");
  }
}

// A media item already in trash (deletedAt already set) gets permanently
// removed instead of soft-deleted again — soft-deleting an already-trashed
// item is a no-op that would strand it in trash forever, so the Trash tab's
// "delete selected" calls this same endpoint on items it's already showing.
export async function DELETE(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { id } = await params;
  await connectDB();

  const media = await Media.findById(id);
  if (!media) return notFound("Media not found");

  const membership = await Membership.findOne({ timelineId: media.timelineId, userId: user._id, status: "active" });
  if (!membership) return unauthorized("You don't have access to this timeline");
  const permError = checkPermission("deleteMedia", membership);
  if (permError) return permError;

  const alreadyTrashed = Boolean(media.deletedAt);

  try {
    if (alreadyTrashed) {
      await Promise.all(
        [media.storageKey, media.thumbnailKey, media.previewKey]
          .filter(Boolean)
          .map((key) => storage.remove(key).catch((err) => console.error("Failed to remove storage key:", key, err)))
      );
      await Media.deleteOne({ _id: media._id });

      await logActivity({
        userId: user._id,
        timelineId: media.timelineId,
        action: "media_permanently_deleted",
        targetType: "media",
        targetId: media._id,
        ip: await clientIp(),
      });

      return NextResponse.json({ ok: true, permanent: true });
    }

    media.deletedAt = new Date();
    await media.save();
    await syncDaySummary(media.timelineId, media.dayKey);

    await logActivity({
      userId: user._id,
      timelineId: media.timelineId,
      action: "media_deleted",
      targetType: "media",
      targetId: media._id,
      ip: await clientIp(),
    });

    return NextResponse.json({ ok: true, permanent: false });
  } catch (err) {
    return serverError(err, "Failed to delete media");
  }
}
