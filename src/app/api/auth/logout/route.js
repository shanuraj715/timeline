import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/db/connect";
import { revokeSessionByToken, revokeAllSessionsForUser } from "@/lib/auth/session";
import { clearAuthCookies, REFRESH_COOKIE } from "@/lib/auth/cookies";
import { getCurrentUser, clientIp } from "@/lib/auth/guards";
import { logSecurityEvent } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";
import { badRequest } from "@/lib/apiError";

export async function POST(request) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  await connectDB();
  const body = await request.json().catch(() => ({}));
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  const user = await getCurrentUser();
  const ip = await clientIp();

  if (body?.everywhere && user) {
    await revokeAllSessionsForUser(user._id, "logout_everywhere");
  } else if (refreshToken) {
    await revokeSessionByToken(refreshToken);
  }

  if (user) {
    await logSecurityEvent({
      userId: user._id,
      action: body?.everywhere ? "logout_everywhere" : "logout",
      ip,
    });
  }

  const response = NextResponse.json({ ok: true });
  clearAuthCookies(response);
  return response;
}
