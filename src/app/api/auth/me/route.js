import { NextResponse } from "next/server";
import { getCurrentUser, unauthorized } from "@/lib/auth/guards";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  return NextResponse.json({ user: user.toSafeJSON() });
}
