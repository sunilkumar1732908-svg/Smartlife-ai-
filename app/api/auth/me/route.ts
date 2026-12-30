import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/session";

export async function GET() {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: current.user.id,
      email: current.user.email,
      planTier: current.user.planTier,
      onboardingCompleted: current.user.onboardingCompleted,
      createdAt: current.user.createdAt,
    },
    profile: current.profile,
    preferences: current.preferences,
  });
}
