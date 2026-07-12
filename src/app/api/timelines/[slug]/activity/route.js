import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import ActivityLog from "@/models/ActivityLog";
import "@/models/User"; // registers User for .populate("userId")
import { getCurrentUser, unauthorized, getTimelineAndMembership, checkPermission } from "@/lib/auth/guards";

/** Family-facing activity feed for a timeline — security events are deliberately excluded. */
export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("viewActivityLog", membership);
  if (permError) return permError;

  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");
  const limit = Math.min(Number(searchParams.get("limit")) || 40, 100);

  const query = { timelineId: timeline._id, kind: "activity" };
  if (cursor) query.createdAt = { $lt: new Date(cursor) };

  const entries = await ActivityLog.find(query).sort({ createdAt: -1 }).limit(limit + 1).populate("userId", "name avatarUrl");
  const hasMore = entries.length > limit;
  const page = hasMore ? entries.slice(0, limit) : entries;

  return NextResponse.json({
    activity: page.map((e) => ({
      id: e._id.toString(),
      action: e.action,
      targetType: e.targetType,
      metadata: e.metadata,
      user: e.userId ? { name: e.userId.name, avatarUrl: e.userId.avatarUrl } : null,
      createdAt: e.createdAt,
    })),
    hasMore,
    nextCursor: hasMore ? page[page.length - 1].createdAt.toISOString() : null,
  });
}
