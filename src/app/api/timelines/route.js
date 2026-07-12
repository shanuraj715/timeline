import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Timeline from "@/models/Timeline";
import Membership from "@/models/Membership";
import Media from "@/models/Media";
import DaySummary from "@/models/DaySummary";
import { createTimelineSchema } from "@/lib/validation/timeline";
import { parseJson, serverError, badRequest } from "@/lib/apiError";
import { getCurrentUser, unauthorized, clientIp } from "@/lib/auth/guards";
import { generateUniqueSlug } from "@/lib/slug";
import { logActivity } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";
import { signMediaToken } from "@/lib/auth/mediaToken";

/** Lists every timeline the current user belongs to, newest activity first. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  await connectDB();

  const memberships = await Membership.find({ userId: user._id, status: "active" }).lean();
  const timelineIds = memberships.map((m) => m.timelineId);
  const roleByTimeline = new Map(memberships.map((m) => [m.timelineId.toString(), m.role]));

  const timelines = await Timeline.find({ _id: { $in: timelineIds }, deletedAt: null })
    .populate("coverMediaId")
    .sort({ updatedAt: -1 })
    .lean();

  const counts = await Media.aggregate([
    { $match: { timelineId: { $in: timelineIds }, deletedAt: null } },
    { $group: { _id: "$timelineId", count: { $sum: 1 } } },
  ]);
  const countByTimeline = new Map(counts.map((c) => [c._id.toString(), c.count]));

  // Timelines without a manually-chosen cover fall back to their most
  // recent day's cover photo, so new timelines don't show a blank card.
  const needsFallback = timelines.filter((t) => !t.coverMediaId).map((t) => t._id);
  const fallbackCovers = needsFallback.length
    ? await DaySummary.find({ timelineId: { $in: needsFallback } })
        .sort({ dayKey: -1 })
        .populate("coverMediaId")
    : [];
  const fallbackByTimeline = new Map();
  for (const summary of fallbackCovers) {
    const key = summary.timelineId.toString();
    if (!fallbackByTimeline.has(key) && summary.coverMediaId) {
      fallbackByTimeline.set(key, summary.coverMediaId);
    }
  }

  return NextResponse.json({
    timelines: timelines.map((t) => {
      const cover = t.coverMediaId || fallbackByTimeline.get(t._id.toString());
      return {
        id: t._id.toString(),
        title: t.title,
        description: t.description,
        slug: t.slug,
        coverMedia: cover
          ? {
              id: cover._id.toString(),
              thumbnailUrl: `/api/media/${cover._id}/thumbnail?token=${signMediaToken({
                mediaId: cover._id,
                timelineId: t._id,
                userId: user._id,
              })}`,
            }
          : null,
        role: roleByTimeline.get(t._id.toString()),
        mediaCount: countByTimeline.get(t._id.toString()) || 0,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      };
    }),
  });
}

/** Creates a new timeline; the creator becomes its owner. */
export async function POST(request) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { data, error } = await parseJson(request, createTimelineSchema);
  if (error) return error;

  try {
    await connectDB();
    const slug = await generateUniqueSlug(data.title);

    const timeline = await Timeline.create({
      title: data.title,
      description: data.description,
      slug,
      ownerId: user._id,
    });

    await Membership.create({
      timelineId: timeline._id,
      userId: user._id,
      role: "owner",
      status: "active",
    });

    await logActivity({
      userId: user._id,
      timelineId: timeline._id,
      action: "timeline_created",
      targetType: "timeline",
      targetId: timeline._id,
      ip: await clientIp(),
    });

    return NextResponse.json(
      {
        timeline: {
          id: timeline._id.toString(),
          title: timeline.title,
          description: timeline.description,
          slug: timeline.slug,
          role: "owner",
          mediaCount: 0,
          createdAt: timeline.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return serverError(err, "Failed to create timeline");
  }
}
