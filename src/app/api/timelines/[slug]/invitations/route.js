import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Invitation from "@/models/Invitation";
import Membership from "@/models/Membership";
import User from "@/models/User";
import { customAlphabet } from "nanoid";
import { inviteMemberSchema } from "@/lib/validation/timeline";
import { parseJson, badRequest, serverError } from "@/lib/apiError";
import {
  getCurrentUser,
  unauthorized,
  getTimelineAndMembership,
  checkPermission,
  clientIp,
} from "@/lib/auth/guards";
import { logActivity } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";

const tokenId = customAlphabet("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", 32);
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("inviteMembers", membership);
  if (permError) return permError;

  const invitations = await Invitation.find({ timelineId: timeline._id, status: "pending" }).sort({
    createdAt: -1,
  });

  return NextResponse.json({
    invitations: invitations.map((i) => ({
      id: i._id.toString(),
      email: i.email,
      role: i.role,
      expiresAt: i.expiresAt,
      createdAt: i.createdAt,
    })),
  });
}

export async function POST(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { slug } = await params;
  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) return unauthorized("You don't have access to this timeline");

  const permError = checkPermission("inviteMembers", membership);
  if (permError) return permError;

  const { data, error } = await parseJson(request, inviteMemberSchema);
  if (error) return error;

  try {
    const existingUser = await User.findOne({ email: data.email });
    if (existingUser) {
      const existingMembership = await Membership.findOne({
        timelineId: timeline._id,
        userId: existingUser._id,
        status: "active",
      });
      if (existingMembership) return badRequest("This person is already a member");
    }

    await Invitation.updateMany(
      { timelineId: timeline._id, email: data.email, status: "pending" },
      { $set: { status: "revoked" } }
    );

    const invitation = await Invitation.create({
      timelineId: timeline._id,
      email: data.email,
      role: data.role,
      token: tokenId(),
      invitedBy: user._id,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    });

    await logActivity({
      userId: user._id,
      timelineId: timeline._id,
      action: "member_invited",
      targetType: "invitation",
      targetId: invitation._id,
      metadata: { email: data.email, role: data.role },
      ip: await clientIp(),
    });

    return NextResponse.json(
      {
        invitation: {
          id: invitation._id.toString(),
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt,
          inviteUrl: `${process.env.APP_URL || ""}/invite/${invitation.token}`,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return serverError(err, "Failed to create invitation");
  }
}
