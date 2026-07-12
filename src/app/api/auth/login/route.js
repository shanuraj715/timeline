import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { connectDB } from "@/lib/db/connect";
import User from "@/models/User";
import { loginSchema } from "@/lib/validation/auth";
import { parseJson, badRequest, serverError } from "@/lib/apiError";
import { verifyPassword } from "@/lib/auth/password";
import { signAccessToken } from "@/lib/auth/jwt";
import { createSession } from "@/lib/auth/session";
import { setAccessCookie, setRefreshCookie } from "@/lib/auth/cookies";
import { describeDevice } from "@/lib/auth/device";
import { rateLimit } from "@/lib/auth/rateLimit";
import { recordFailedLogin, recordSuccessfulLogin, lockoutMessage } from "@/lib/auth/lockout";
import { logSecurityEvent } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";

// A precomputed bcrypt hash of a random value, compared against when the
// email doesn't exist, so "unknown email" and "wrong password" take the
// same amount of time and don't leak which case occurred via a timing side channel.
const DUMMY_HASH = "$2a$12$C6UzMDM.H6dfI/f/IKcEeOoWQEG8h0VZ0N7X2v6HqF3v8m8V8m8V8";

export async function POST(request) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const userAgent = h.get("user-agent") || "";

  const { allowed } = rateLimit(`login:${ip}`, { limit: 30, windowMs: 15 * 60 * 1000 });
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many login attempts from this network. Please try again later.", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  const { data, error } = await parseJson(request, loginSchema);
  if (error) return error;

  try {
    await connectDB();
    const user = await User.findOne({ email: data.email });

    if (!user) {
      await verifyPassword(data.password, DUMMY_HASH);
      await logSecurityEvent({ action: "login_failed", ip, userAgent, metadata: { email: data.email, reason: "no_such_user" } });
      return NextResponse.json({ error: "Invalid email or password", code: "INVALID_CREDENTIALS" }, { status: 401 });
    }

    if (user.isLocked()) {
      await logSecurityEvent({ userId: user._id, action: "login_blocked_locked", ip, userAgent });
      return NextResponse.json(
        { error: lockoutMessage(user), code: "ACCOUNT_LOCKED", lockUntil: user.lockUntil },
        { status: 423 }
      );
    }

    const validPassword = await verifyPassword(data.password, user.passwordHash);
    if (!validPassword) {
      await recordFailedLogin(user);
      await logSecurityEvent({
        userId: user._id,
        action: "login_failed",
        ip,
        userAgent,
        metadata: { failedLoginAttempts: user.failedLoginAttempts, locked: user.isLocked() },
      });

      if (user.isLocked()) {
        return NextResponse.json(
          { error: lockoutMessage(user), code: "ACCOUNT_LOCKED", lockUntil: user.lockUntil },
          { status: 423 }
        );
      }
      return NextResponse.json({ error: "Invalid email or password", code: "INVALID_CREDENTIALS" }, { status: 401 });
    }

    await recordSuccessfulLogin(user);

    const { token: refreshToken } = await createSession({
      userId: user._id,
      device: describeDevice(userAgent),
      userAgent,
      ip,
      rememberMe: Boolean(data.rememberMe),
    });
    const accessToken = await signAccessToken({ userId: user._id, role: user.role });

    await logSecurityEvent({ userId: user._id, action: "login_success", ip, userAgent });

    const response = NextResponse.json({ user: user.toSafeJSON() });
    setAccessCookie(response, accessToken);
    setRefreshCookie(response, refreshToken, { rememberMe: Boolean(data.rememberMe) });
    return response;
  } catch (err) {
    return serverError(err, "Failed to log in");
  }
}

