import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import DaySummary from "@/models/DaySummary";
import "@/models/Media"; // registers Media for .populate("coverMediaId")
import { getCurrentUser, unauthorized, getTimelineAndMembership, checkPermission } from "@/lib/auth/guards";
import { signMediaToken } from "@/lib/auth/mediaToken";

const DEFAULT_LIMIT = 30;

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("viewTimeline", membership);
  if (permError) return permError;

  const { searchParams } = new URL(request.url);
  const direction = searchParams.get("direction"); // "older" | "newer" | null
  const cursor = searchParams.get("cursor");
  const limit = Math.min(Number(searchParams.get("limit")) || DEFAULT_LIMIT, 100);

  const baseQuery = { timelineId: timeline._id };
  let query = { ...baseQuery };
  let sort = { dayKey: -1 };

  if (direction === "older" && cursor) {
    query.dayKey = { $lt: cursor };
    sort = { dayKey: -1 };
  } else if (direction === "newer" && cursor) {
    query.dayKey = { $gt: cursor };
    sort = { dayKey: 1 };
  }

  let rows = await DaySummary.find(query).sort(sort).limit(limit).populate("coverMediaId").lean();

  // Always return ascending (oldest -> newest) so the client can append directly.
  if (sort.dayKey === -1) rows = rows.reverse();

  const days = rows.map((row) => {
    const cover = row.coverMediaId;
    return {
      dayKey: row.dayKey,
      date: row.date,
      mediaCount: row.mediaCount,
      favoriteCount: row.favoriteCount,
      cover: cover
        ? {
            id: cover._id.toString(),
            type: cover.type,
            width: cover.width,
            height: cover.height,
            thumbnailUrl: `/api/media/${cover._id}/thumbnail?token=${signMediaToken({
              mediaId: cover._id,
              timelineId: timeline._id,
              userId: user._id,
            })}`,
          }
        : null,
    };
  });

  const oldestReturned = days[0]?.dayKey;
  const newestReturned = days[days.length - 1]?.dayKey;

  const [hasOlder, hasNewer] = await Promise.all([
    oldestReturned
      ? DaySummary.exists({ ...baseQuery, dayKey: { $lt: oldestReturned } })
      : DaySummary.exists(baseQuery),
    newestReturned ? DaySummary.exists({ ...baseQuery, dayKey: { $gt: newestReturned } }) : false,
  ]);

  return NextResponse.json({
    days,
    hasMore: { older: Boolean(hasOlder), newer: Boolean(hasNewer) },
  });
}
