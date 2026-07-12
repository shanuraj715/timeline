import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Media from "@/models/Media";
import { searchMediaSchema } from "@/lib/validation/media";
import { badRequest, fromZodError } from "@/lib/apiError";
import { getCurrentUser, unauthorized, getTimelineAndMembership, checkPermission } from "@/lib/auth/guards";
import { signMediaToken } from "@/lib/auth/mediaToken";
import { serializeMedia } from "@/lib/media/serialize";
import { ZodError } from "zod";

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("search", membership);
  if (permError) return permError;

  const { searchParams } = new URL(request.url);
  const raw = {
    q: searchParams.get("q") || undefined,
    year: searchParams.get("year") || undefined,
    month: searchParams.get("month") || undefined,
    tags: searchParams.get("tags") ? searchParams.get("tags").split(",").filter(Boolean) : undefined,
    people: searchParams.get("people") ? searchParams.get("people").split(",").filter(Boolean) : undefined,
    location: searchParams.get("location") || undefined,
    favorite: searchParams.has("favorite") ? searchParams.get("favorite") === "true" : undefined,
    type: searchParams.get("type") || undefined,
    dateFrom: searchParams.get("dateFrom") || undefined,
    dateTo: searchParams.get("dateTo") || undefined,
    cursor: searchParams.get("cursor") || undefined,
    limit: searchParams.get("limit") || undefined,
  };

  let data;
  try {
    data = searchMediaSchema.parse(raw);
  } catch (err) {
    if (err instanceof ZodError) return fromZodError(err);
    throw err;
  }

  const query = {
    timelineId: timeline._id,
    deletedAt: null,
    processingStatus: "ready",
  };

  if (data.q) query.$text = { $search: data.q };
  if (data.type) query.type = data.type;
  if (data.favorite !== undefined) query.favorite = data.favorite;
  if (data.tags?.length) query.tags = { $in: data.tags };
  if (data.people?.length) query.people = { $in: data.people };
  if (data.location) query["location.name"] = { $regex: escapeRegex(data.location), $options: "i" };

  const dateConditions = {};
  if (data.year) {
    const start = new Date(Date.UTC(data.year, 0, 1));
    const end = new Date(Date.UTC(data.year + 1, 0, 1));
    dateConditions.$gte = start;
    dateConditions.$lt = end;
  }
  if (data.dateFrom) dateConditions.$gte = data.dateFrom;
  if (data.dateTo) dateConditions.$lte = data.dateTo;
  if (Object.keys(dateConditions).length) query.captureDate = dateConditions;

  if (data.month) query.$expr = { $eq: [{ $month: "$captureDate" }, data.month] };

  if (data.cursor) {
    const cursorDate = new Date(data.cursor);
    if (Number.isNaN(cursorDate.getTime())) return badRequest("Invalid cursor");
    query.captureDate = { ...(query.captureDate || {}), $lt: cursorDate };
  }

  const projection = data.q ? { score: { $meta: "textScore" } } : {};
  const sort = data.q ? { score: { $meta: "textScore" }, captureDate: -1 } : { captureDate: -1 };

  const results = await Media.find(query, projection)
    .sort(sort)
    .limit(data.limit + 1)
    .lean();

  const hasMore = results.length > data.limit;
  const page = hasMore ? results.slice(0, data.limit) : results;

  return NextResponse.json({
    results: page.map((item) =>
      serializeMedia(item, signMediaToken({ mediaId: item._id, timelineId: timeline._id, userId: user._id }))
    ),
    hasMore,
    nextCursor: hasMore ? page[page.length - 1].captureDate.toISOString() : null,
  });
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
