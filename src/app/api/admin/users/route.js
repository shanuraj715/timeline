import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import User from "@/models/User";
import { requireSuperAdmin } from "@/lib/auth/guards";

export async function GET(request) {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  await connectDB();
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const limit = Math.min(Number(searchParams.get("limit")) || 50, 100);

  const query = q
    ? { $or: [{ name: { $regex: q, $options: "i" } }, { email: { $regex: q, $options: "i" } }] }
    : {};

  const users = await User.find(query).sort({ createdAt: -1 }).limit(limit);

  return NextResponse.json({
    users: users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      role: u.role,
      isLocked: u.isLocked(),
      lockUntil: u.lockUntil,
      failedLoginAttempts: u.failedLoginAttempts,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    })),
  });
}
