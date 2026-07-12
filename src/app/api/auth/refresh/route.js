import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { connectDB } from "@/lib/db/connect";
import User from "@/models/User";
import { rotateRefreshToken } from "@/lib/auth/session";
import { signAccessToken } from "@/lib/auth/jwt";
import { setAccessCookie, setRefreshCookie, clearAuthCookies, REFRESH_COOKIE } from "@/lib/auth/cookies";
import { logSecurityEvent } from "@/lib/logger";
import { unauthorized } from "@/lib/auth/guards";
import { verifyCsrf } from "@/lib/auth/csrf";
import { badRequest } from "@/lib/apiError";

export async function POST(request) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  await connectDB();

  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return unauthorized("No active session");

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

  const result = await rotateRefreshToken(refreshToken);

  if (!result) {
    const response = unauthorized("Session expired, please log in again");
    clearAuthCookies(response);
    return response;
  }

  if (result.reused) {
    await logSecurityEvent({
      userId: result.userId,
      action: "refresh_token_reuse_detected",
      ip,
      metadata: { note: "All sessions revoked as a precaution." },
    });
    const response = unauthorized("Session invalidated for your security, please log in again");
    clearAuthCookies(response);
    return response;
  }

  const user = await User.findById(result.session.userId);
  if (!user) {
    const response = unauthorized("Account no longer exists");
    clearAuthCookies(response);
    return response;
  }

  const accessToken = await signAccessToken({ userId: user._id, role: user.role });

  const response = NextResponse.json({ ok: true });
  setAccessCookie(response, accessToken);
  setRefreshCookie(response, result.token, { rememberMe: result.session.rememberMe });
  return response;
}
