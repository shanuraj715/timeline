import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import Session from "@/models/Session";
import { getCurrentUser, unauthorized, notFound, clientIp } from "@/lib/auth/guards";
import { logSecurityEvent } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";
import { badRequest } from "@/lib/apiError";

export async function DELETE(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  await connectDB();
  const { id } = await params;

  const session = await Session.findOne({ _id: id, userId: user._id });
  if (!session) return notFound("Session not found");

  session.revoked = true;
  session.revokedReason = "user_revoked";
  await session.save();

  await logSecurityEvent({ userId: user._id, action: "session_revoked", ip: await clientIp(), metadata: { sessionId: id } });

  return NextResponse.json({ ok: true });
}
