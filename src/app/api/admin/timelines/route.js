import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Timeline from "@/models/Timeline";
import Membership from "@/models/Membership";
import Media from "@/models/Media";
import "@/models/User"; // registers User for .populate("ownerId")
import { requireSuperAdmin } from "@/lib/auth/guards";

export async function GET(request) {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  await connectDB();
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const limit = Math.min(Number(searchParams.get("limit")) || 50, 100);

  const query = { deletedAt: null, ...(q ? { title: { $regex: q, $options: "i" } } : {}) };
  const timelines = await Timeline.find(query).sort({ createdAt: -1 }).limit(limit).populate("ownerId", "name email");

  const ids = timelines.map((t) => t._id);
  const [memberCounts, mediaCounts] = await Promise.all([
    Membership.aggregate([{ $match: { timelineId: { $in: ids }, status: "active" } }, { $group: { _id: "$timelineId", count: { $sum: 1 } } }]),
    Media.aggregate([{ $match: { timelineId: { $in: ids }, deletedAt: null } }, { $group: { _id: "$timelineId", count: { $sum: 1 } } }]),
  ]);
  const memberByTimeline = new Map(memberCounts.map((m) => [m._id.toString(), m.count]));
  const mediaByTimeline = new Map(mediaCounts.map((m) => [m._id.toString(), m.count]));

  return NextResponse.json({
    timelines: timelines.map((t) => ({
      id: t._id.toString(),
      title: t.title,
      slug: t.slug,
      owner: t.ownerId ? { name: t.ownerId.name, email: t.ownerId.email } : null,
      memberCount: memberByTimeline.get(t._id.toString()) || 0,
      mediaCount: mediaByTimeline.get(t._id.toString()) || 0,
      createdAt: t.createdAt,
    })),
  });
}
