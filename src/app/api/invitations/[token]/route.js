import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Invitation from "@/models/Invitation";
import "@/models/Timeline";
import "@/models/User"; // registers the User model so .populate("invitedBy") can resolve it
import { getCurrentUser, unauthorized, notFound } from "@/lib/auth/guards";

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { token } = await params;
  await connectDB();

  const invitation = await Invitation.findOne({ token })
    .populate("timelineId", "title description slug")
    .populate("invitedBy", "name");
  if (!invitation) return notFound("Invitation not found");

  const expired = invitation.expiresAt.getTime() < Date.now();
  const status = expired && invitation.status === "pending" ? "expired" : invitation.status;

  return NextResponse.json({
    invitation: {
      status,
      role: invitation.role,
      email: invitation.email,
      timeline: invitation.timelineId
        ? { title: invitation.timelineId.title, description: invitation.timelineId.description }
        : null,
      invitedBy: invitation.invitedBy?.name || "A member",
      emailMatches: invitation.email === user.email,
    },
  });
}
