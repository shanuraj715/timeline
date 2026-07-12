import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Membership from "@/models/Membership";
import { updateMemberRoleSchema } from "@/lib/validation/timeline";
import { parseJson, badRequest, serverError } from "@/lib/apiError";
import {
  getCurrentUser,
  unauthorized,
  notFound,
  forbidden,
  getTimelineAndMembership,
  checkPermission,
  clientIp,
} from "@/lib/auth/guards";
import { canAssignRole } from "@/lib/rbac/permissions";
import { logActivity } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";

export async function PATCH(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug, userId } = await params;
  await connectDB();
  const { timeline, membership: actorMembership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !actorMembership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("changeMemberRole", actorMembership);
  if (permError) return permError;

  const { data, error } = await parseJson(request, updateMemberRoleSchema);
  if (error) return error;

  const target = await Membership.findOne({ timelineId: timeline._id, userId });
  if (!target) return notFound("Member not found");
  if (target.role === "owner") return forbidden("The timeline owner's role can't be changed here");
  if (!canAssignRole(actorMembership.role, data.role)) {
    return forbidden("You can't grant that role");
  }

  try {
    target.role = data.role;
    await target.save();

    await logActivity({
      userId: user._id,
      timelineId: timeline._id,
      action: "member_role_changed",
      targetType: "user",
      targetId: target.userId,
      metadata: { role: data.role },
      ip: await clientIp(),
    });

    return NextResponse.json({ ok: true, role: target.role });
  } catch (err) {
    return serverError(err, "Failed to update member role");
  }
}

export async function DELETE(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug, userId } = await params;
  await connectDB();
  const { timeline, membership: actorMembership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !actorMembership) return unauthorized("You don't have access to this timeline");

  const isSelfRemoval = userId === user._id.toString();
  if (!isSelfRemoval) {
    const permError = checkPermission("removeMembers", actorMembership);
    if (permError) return permError;
  }

  const target = await Membership.findOne({ timelineId: timeline._id, userId });
  if (!target) return notFound("Member not found");
  if (target.role === "owner") {
    return forbidden("The timeline owner can't be removed. Transfer ownership first.");
  }

  try {
    await target.deleteOne();

    await logActivity({
      userId: user._id,
      timelineId: timeline._id,
      action: isSelfRemoval ? "member_left" : "member_removed",
      targetType: "user",
      targetId: target.userId,
      ip: await clientIp(),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Failed to remove member");
  }
}
