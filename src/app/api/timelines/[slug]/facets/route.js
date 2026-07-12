import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Media from "@/models/Media";
import { getCurrentUser, unauthorized, getTimelineAndMembership, checkPermission } from "@/lib/auth/guards";

/** Distinct tags/people/years in this timeline, powering search autocomplete. */
export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("search", membership);
  if (permError) return permError;

  const baseQuery = { timelineId: timeline._id, deletedAt: null, processingStatus: "ready" };

  const [tags, people, years] = await Promise.all([
    Media.distinct("tags", baseQuery),
    Media.distinct("people", baseQuery),
    Media.aggregate([
      { $match: baseQuery },
      { $group: { _id: { $year: "$captureDate" } } },
      { $sort: { _id: -1 } },
    ]),
  ]);

  return NextResponse.json({
    tags: tags.sort((a, b) => a.localeCompare(b)),
    people: people.sort((a, b) => a.localeCompare(b)),
    years: years.map((y) => y._id),
  });
}
