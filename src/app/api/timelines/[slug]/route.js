import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Membership from "@/models/Membership";
import DaySummary from "@/models/DaySummary";
import "@/models/Media"; // registers Media for .populate("coverMediaId")
import { updateTimelineSchema } from "@/lib/validation/timeline";
import { signMediaToken } from "@/lib/auth/mediaToken";
import { parseJson, serverError, badRequest } from "@/lib/apiError";
import {
  getCurrentUser,
  unauthorized,
  getTimelineAndMembership,
  checkPermission,
  clientIp,
} from "@/lib/auth/guards";
import { logActivity } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  await timeline.populate("coverMediaId");

  const memberCount = await Membership.countDocuments({ timelineId: timeline._id, status: "active" });

  let cover = timeline.coverMediaId;
  if (!cover) {
    const latestDay = await DaySummary.findOne({ timelineId: timeline._id })
      .sort({ dayKey: -1 })
      .populate("coverMediaId");
    cover = latestDay?.coverMediaId || null;
  }

  return NextResponse.json({
    timeline: {
      id: timeline._id.toString(),
      title: timeline.title,
      description: timeline.description,
      slug: timeline.slug,
      coverMedia: cover
        ? {
            id: cover._id.toString(),
            thumbnailUrl: `/api/media/${cover._id}/thumbnail?token=${signMediaToken({
              mediaId: cover._id,
              timelineId: timeline._id,
              userId: user._id,
            })}`,
          }
        : null,
      settings: timeline.settings,
      role: membership.role,
      memberCount,
      createdAt: timeline.createdAt,
      updatedAt: timeline.updatedAt,
    },
  });
}

export async function PATCH(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;

  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("editTimelineDetails", membership);
  if (permError) return permError;

  const { data, error } = await parseJson(request, updateTimelineSchema);
  if (error) return error;

  try {
    if (data.title !== undefined) timeline.title = data.title;
    if (data.description !== undefined) timeline.description = data.description;
    if (data.coverMediaId !== undefined) timeline.coverMediaId = data.coverMediaId || null;
    if (data.settings) Object.assign(timeline.settings, data.settings);
    await timeline.save();

    await logActivity({
      userId: user._id,
      timelineId: timeline._id,
      action: "timeline_updated",
      targetType: "timeline",
      targetId: timeline._id,
      ip: await clientIp(),
    });

    return NextResponse.json({
      timeline: {
        id: timeline._id.toString(),
        title: timeline.title,
        description: timeline.description,
        slug: timeline.slug,
        settings: timeline.settings,
      },
    });
  } catch (err) {
    return serverError(err, "Failed to update timeline");
  }
}

export async function DELETE(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;

  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("deleteTimeline", membership);
  if (permError) return permError;

  try {
    timeline.deletedAt = new Date();
    await timeline.save();

    await logActivity({
      userId: user._id,
      timelineId: timeline._id,
      action: "timeline_deleted",
      targetType: "timeline",
      targetId: timeline._id,
      ip: await clientIp(),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Failed to delete timeline");
  }
}
