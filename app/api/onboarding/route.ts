import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { onboardingSchema } from "@/lib/validations/schemas";
import { seedSampleDataForUser } from "@/lib/auth/seed-sample";

export async function POST(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = onboardingSchema.safeParse({
      ...body,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid onboarding data" },
        { status: 400 }
      );
    }

    const {
      fullName,
      currency,
      timezone,
      productivityStyle,
      focusAreas,
      primaryGoalTitle,
      weatherCity,
    } = parsed.data;

    await prisma.user.update({
      where: { id: current.user.id },
      data: { onboardingCompleted: true },
    });

    await prisma.profile.upsert({
      where: { userId: current.user.id },
      update: {
        ...(fullName ? { fullName } : {}),
        ...(weatherCity ? { weatherCity } : {}),
      },
      create: {
        userId: current.user.id,
        fullName: fullName || current.user.email.split("@")[0],
        weatherCity: weatherCity || null,
      },
    });

    await prisma.userPreference.upsert({
      where: { userId: current.user.id },
      update: {
        currency,
        timezone,
        productivityStyle,
        focusAreas,
      },
      create: {
        userId: current.user.id,
        currency,
        timezone,
        productivityStyle,
        focusAreas,
      },
    });

    if (primaryGoalTitle?.trim()) {
      await prisma.goal.create({
        data: {
          userId: current.user.id,
          title: primaryGoalTitle.trim(),
          category: "PERSONAL_DEVELOPMENT",
          targetValue: 100,
          currentValue: 0,
          unit: "%",
          status: "ACTIVE",
        },
      });
    }

    if (body.includeSampleData === true) {
      await seedSampleDataForUser(current.user.id);
    }

    return NextResponse.json({ ok: true, redirect: "/dashboard" });
  } catch (error) {
    console.error("Onboarding error:", error);
    return NextResponse.json(
      { error: "Unable to save onboarding preferences." },
      { status: 500 }
    );
  }
}
