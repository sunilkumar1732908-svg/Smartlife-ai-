import { NextResponse } from "next/server";
import { createUserSession } from "@/lib/auth/session";
import { getOrCreateDemoUser } from "@/lib/auth/seed-sample";

export async function POST() {
  try {
    const user = await getOrCreateDemoUser();
    await createUserSession(user.id);
    return NextResponse.json({ ok: true, redirect: "/dashboard" });
  } catch (error) {
    console.error("Demo login error:", error);
    return NextResponse.json(
      { error: "Failed to initialize demo workspace." },
      { status: 500 }
    );
  }
}
