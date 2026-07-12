import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import User from "@/models/User";
import { requireSuperAdmin, notFound, clientIp } from "@/lib/auth/guards";
import { parseJson, badRequest } from "@/lib/apiError";
import { revokeAllSessionsForUser } from "@/lib/auth/session";
import { logSecurityEvent } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";

const patchSchema = z.object({
  action: z.enum(["unlock", "promote", "demote"]),
});

export async function PATCH(request, { params }) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const { user: admin, error } = await requireSuperAdmin();
  if (error) return error;

  const { id } = await params;
  await connectDB();

  const { data, error: parseError } = await parseJson(request, patchSchema);
  if (parseError) return parseError;

  const target = await User.findById(id);
  if (!target) return notFound("User not found");

  const ip = await clientIp();

  if (data.action === "unlock") {
    target.failedLoginAttempts = 0;
    target.lockLevel = 0;
    target.lockUntil = null;
    await target.save();
    await logSecurityEvent({ userId: admin._id, action: "admin_unlocked_account", ip, metadata: { targetUserId: id } });
  } else if (data.action === "promote") {
    target.role = "superadmin";
    await target.save();
    await logSecurityEvent({ userId: admin._id, action: "admin_promoted_user", ip, metadata: { targetUserId: id } });
  } else if (data.action === "demote") {
    if (target._id.equals(admin._id)) return badRequest("You can't demote your own account");
    target.role = "user";
    await target.save();
    await revokeAllSessionsForUser(target._id, "demoted_by_admin");
    await logSecurityEvent({ userId: admin._id, action: "admin_demoted_user", ip, metadata: { targetUserId: id } });
  }

  return NextResponse.json({ ok: true, role: target.role, isLocked: target.isLocked() });
}
