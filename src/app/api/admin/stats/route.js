import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import User from "@/models/User";
import Timeline from "@/models/Timeline";
import Media from "@/models/Media";
import { requireSuperAdmin } from "@/lib/auth/guards";

export async function GET() {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  await connectDB();

  const [userCount, timelineCount, mediaCount, storageBytes, lockedCount] = await Promise.all([
    User.countDocuments({}),
    Timeline.countDocuments({ deletedAt: null }),
    Media.countDocuments({ deletedAt: null }),
    Media.aggregate([{ $match: { deletedAt: null } }, { $group: { _id: null, total: { $sum: "$size" } } }]),
    User.countDocuments({ lockUntil: { $gt: new Date() } }),
  ]);

  return NextResponse.json({
    userCount,
    timelineCount,
    mediaCount,
    storageBytes: storageBytes[0]?.total || 0,
    lockedAccountCount: lockedCount,
  });
}
