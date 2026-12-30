import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { hashPassword, createUserSession } from "@/lib/auth/session";
import { registerSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        onboardingCompleted: false,
        profile: {
          create: {
            fullName: parsed.data.fullName.trim(),
          },
        },
        preferences: {
          create: {
            theme: "dark",
            currency: "USD",
          },
        },
      },
      include: {
        profile: true,
        preferences: true,
      },
    });

    await createUserSession(user.id);

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          onboardingCompleted: user.onboardingCompleted,
          profile: user.profile,
          preferences: user.preferences,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
