import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Membership from "@/models/Membership";
import "@/models/User"; // registers the User model so .populate("userId") can resolve it
import { getCurrentUser, unauthorized, getTimelineAndMembership, checkPermission } from "@/lib/auth/guards";

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("viewTimeline", membership);
  if (permError) return permError;

  const memberships = await Membership.find({ timelineId: timeline._id, status: "active" })
    .populate("userId", "name email avatarUrl")
    .sort({ role: 1, joinedAt: 1 })
    .lean();

  return NextResponse.json({
    members: memberships
      .filter((m) => m.userId)
      .map((m) => ({
        userId: m.userId._id.toString(),
        name: m.userId.name,
        email: m.userId.email,
        avatarUrl: m.userId.avatarUrl,
        role: m.role,
        joinedAt: m.joinedAt,
      })),
  });
}
