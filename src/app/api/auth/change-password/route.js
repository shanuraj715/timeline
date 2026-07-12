import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import { changePasswordSchema } from "@/lib/validation/auth";
import { parseJson, badRequest, serverError } from "@/lib/apiError";
import { verifyPassword, hashPassword } from "@/lib/auth/password";
import { revokeAllSessionsForUser } from "@/lib/auth/session";
import { clearAuthCookies } from "@/lib/auth/cookies";
import { getCurrentUser, unauthorized, clientIp } from "@/lib/auth/guards";
import { logSecurityEvent } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";

export async function POST(request) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { data, error } = await parseJson(request, changePasswordSchema);
  if (error) return error;

  try {
    await connectDB();
    const ip = await clientIp();

    const valid = await verifyPassword(data.currentPassword, user.passwordHash);
    if (!valid) {
      await logSecurityEvent({ userId: user._id, action: "change_password_failed", ip });
      return badRequest("Current password is incorrect");
    }

    user.passwordHash = await hashPassword(data.newPassword);
    user.passwordChangedAt = new Date();
    await user.save();

    await revokeAllSessionsForUser(user._id, "password_changed");
    await logSecurityEvent({ userId: user._id, action: "change_password_success", ip });

    const response = NextResponse.json({
      ok: true,
      message: "Password changed. Please log in again on all devices.",
    });
    clearAuthCookies(response);
    return response;
  } catch (err) {
    return serverError(err, "Failed to change password");
  }
}
