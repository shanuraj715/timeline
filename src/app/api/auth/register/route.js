import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { connectDB } from "@/lib/db/connect";
import User from "@/models/User";
import { registerSchema } from "@/lib/validation/auth";
import { parseJson, badRequest, serverError } from "@/lib/apiError";
import { hashPassword } from "@/lib/auth/password";
import { signAccessToken } from "@/lib/auth/jwt";
import { createSession } from "@/lib/auth/session";
import { setAccessCookie, setRefreshCookie } from "@/lib/auth/cookies";
import { describeDevice } from "@/lib/auth/device";
import { rateLimit } from "@/lib/auth/rateLimit";
import { logSecurityEvent } from "@/lib/logger";
import { verifyCsrf } from "@/lib/auth/csrf";

export async function POST(request) {
  if (!verifyCsrf(request)) return badRequest("Request could not be verified");

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const userAgent = h.get("user-agent") || "";

  const { allowed } = rateLimit(`register:${ip}`, { limit: 10, windowMs: 60 * 60 * 1000 });
  if (!allowed) return badRequest("Too many registration attempts. Please try again later.");

  const { data, error } = await parseJson(request, registerSchema);
  if (error) return error;

  try {
    await connectDB();

    const existing = await User.findOne({ email: data.email });
    if (existing) {
      return badRequest("An account with this email already exists");
    }

    const passwordHash = await hashPassword(data.password);
    const isBootstrapSuperAdmin =
      process.env.SUPERADMIN_EMAIL &&
      data.email === process.env.SUPERADMIN_EMAIL.toLowerCase();

    const user = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      role: isBootstrapSuperAdmin ? "superadmin" : "user",
      lastLoginAt: new Date(),
    });

    const { token: refreshToken } = await createSession({
      userId: user._id,
      device: describeDevice(userAgent),
      userAgent,
      ip,
      rememberMe: true,
    });
    const accessToken = await signAccessToken({ userId: user._id, role: user.role });

    await logSecurityEvent({
      userId: user._id,
      action: "register",
      ip,
      userAgent,
    });

    const response = NextResponse.json({ user: user.toSafeJSON() }, { status: 201 });
    setAccessCookie(response, accessToken);
    setRefreshCookie(response, refreshToken, { rememberMe: true });
    return response;
  } catch (err) {
    if (err?.code === 11000) return badRequest("An account with this email already exists");
    return serverError(err, "Failed to register");
  }
}
