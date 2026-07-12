import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import ActivityLog from "@/models/ActivityLog";
import "@/models/User"; // registers User for .populate("userId")
import { requireSuperAdmin } from "@/lib/auth/guards";

export async function GET(request) {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  await connectDB();
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");
  const limit = Math.min(Number(searchParams.get("limit")) || 50, 100);

  const query = { kind: "security" };
  if (cursor) query.createdAt = { $lt: new Date(cursor) };

  const entries = await ActivityLog.find(query).sort({ createdAt: -1 }).limit(limit + 1).populate("userId", "name email");
  const hasMore = entries.length > limit;
  const page = hasMore ? entries.slice(0, limit) : entries;

  return NextResponse.json({
    events: page.map((e) => ({
      id: e._id.toString(),
      action: e.action,
      user: e.userId ? { name: e.userId.name, email: e.userId.email } : null,
      ip: e.ip,
      userAgent: e.userAgent,
      metadata: e.metadata,
      createdAt: e.createdAt,
    })),
    hasMore,
    nextCursor: hasMore ? page[page.length - 1].createdAt.toISOString() : null,
  });
}
