import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import { verifyAccessToken } from "@/lib/auth/jwt";
import { ACCESS_COOKIE } from "@/lib/auth/cookies";
import User from "@/models/User";
import Membership from "@/models/Membership";
import Timeline from "@/models/Timeline";
import { permissions } from "@/lib/rbac/permissions";

/** Verifies the access token cookie and loads the current User doc, or null. */
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE)?.value;
  if (!token) return null;

  const claims = await verifyAccessToken(token);
  if (!claims) return null;

  await connectDB();
  const user = await User.findById(claims.userId);
  return user || null;
}

export function unauthorized(message = "Authentication required") {
  return NextResponse.json({ error: message, code: "UNAUTHORIZED" }, { status: 401 });
}

export function forbidden(message = "You do not have permission to do this") {
  return NextResponse.json({ error: message, code: "FORBIDDEN" }, { status: 403 });
}

export function notFound(message = "Not found") {
  return NextResponse.json({ error: message, code: "NOT_FOUND" }, { status: 404 });
}

/** Loads the Timeline by slug and the requesting user's membership in it. */
export async function getTimelineAndMembership(slug, userId) {
  await connectDB();
  const timeline = await Timeline.findOne({ slug, deletedAt: null });
  if (!timeline) return { timeline: null, membership: null };

  const membership = await Membership.findOne({
    timelineId: timeline._id,
    userId,
    status: "active",
  });
  return { timeline, membership };
}

/**
 * requirePermission("uploadMedia") checks the acting user's role in the
 * given timeline against lib/rbac/permissions.js. Returns an error Response
 * to short-circuit with, or null when the caller is authorized.
 */
export function checkPermission(permissionName, membership) {
  const check = permissions[permissionName];
  if (!check) throw new Error(`Unknown permission: ${permissionName}`);
  if (!membership || !check(membership.role)) return forbidden();
  return null;
}

/** Requires the platform superadmin role, verified fresh from the DB (never trust the JWT claim alone for authorization). */
export async function requireSuperAdmin() {
  const user = await getCurrentUser();
  if (!user) return { error: unauthorized() };
  if (user.role !== "superadmin") return { error: forbidden("Superadmin access required") };
  return { user };
}

export async function clientIp() {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}
