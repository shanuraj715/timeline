import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Invitation from "@/models/Invitation";
import Membership from "@/models/Membership";
import Timeline from "@/models/Timeline";
import { getCurrentUser, unauthorized, notFound, clientIp } from "@/lib/auth/guards";
import { badRequest, serverError } from "@/lib/apiError";
import { logActivity } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";

export async function POST(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { token } = await params;
  await connectDB();

  const invitation = await Invitation.findOne({ token });
  if (!invitation) return notFound("Invitation not found");

  if (invitation.status !== "pending") return badRequest("This invitation is no longer valid");
  if (invitation.expiresAt.getTime() < Date.now()) return badRequest("This invitation has expired");
  if (invitation.email !== user.email) {
    return badRequest(`This invitation was sent to ${invitation.email}. Log in with that email to accept it.`);
  }

  try {
    const timeline = await Timeline.findOne({ _id: invitation.timelineId, deletedAt: null });
    if (!timeline) return notFound("This timeline no longer exists");

    await Membership.findOneAndUpdate(
      { timelineId: timeline._id, userId: user._id },
      { $set: { role: invitation.role, status: "active", invitedBy: invitation.invitedBy } },
      { upsert: true, new: true }
    );

    invitation.status = "accepted";
    await invitation.save();

    await logActivity({
      userId: user._id,
      timelineId: timeline._id,
      action: "member_joined",
      targetType: "user",
      targetId: user._id,
      ip: await clientIp(),
    });

    return NextResponse.json({ ok: true, slug: timeline.slug });
  } catch (err) {
    return serverError(err, "Failed to accept invitation");
  }
}
