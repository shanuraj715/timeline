import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Invitation from "@/models/Invitation";
import {
  getCurrentUser,
  unauthorized,
  notFound,
  getTimelineAndMembership,
  checkPermission,
  clientIp,
} from "@/lib/auth/guards";
import { logActivity } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";
import { badRequest, serverError } from "@/lib/apiError";

export async function DELETE(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug, id } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("inviteMembers", membership);
  if (permError) return permError;

  const invitation = await Invitation.findOne({ _id: id, timelineId: timeline._id });
  if (!invitation) return notFound("Invitation not found");

  try {
    invitation.status = "revoked";
    await invitation.save();

    await logActivity({
      userId: user._id,
      timelineId: timeline._id,
      action: "invitation_revoked",
      targetType: "invitation",
      targetId: invitation._id,
      ip: await clientIp(),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Failed to revoke invitation");
  }
}
