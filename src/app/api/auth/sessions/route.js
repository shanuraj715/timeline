import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/db/connect";
import { listActiveSessions, hashToken } from "@/lib/auth/session";
import { getCurrentUser, unauthorized } from "@/lib/auth/guards";
import { REFRESH_COOKIE } from "@/lib/auth/cookies";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  await connectDB();
  const cookieStore = await cookies();
  const currentToken = cookieStore.get(REFRESH_COOKIE)?.value;
  const currentHash = currentToken ? hashToken(currentToken) : null;

  const sessions = await listActiveSessions(user._id);

  return NextResponse.json({
    sessions: sessions.map((s) => ({
      id: s._id.toString(),
      device: s.device,
      ip: s.ip,
      rememberMe: s.rememberMe,
      lastUsedAt: s.lastUsedAt,
      createdAt: s.createdAt,
      isCurrent: s.refreshTokenHash === currentHash,
    })),
  });
}
