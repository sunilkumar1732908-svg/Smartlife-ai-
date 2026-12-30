import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import {
  destroyCurrentSession,
  hashPassword,
  requireApiUser,
  verifyPassword,
} from "@/lib/auth/session";
import { seedSampleDataForUser } from "@/lib/auth/seed-sample";

export async function GET(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get("export") === "json") {
    const userId = current.user.id;
    const [
      tasks,
      events,
      transactions,
      budgets,
      habits,
      goals,
      workouts,
      healthRecords,
    ] = await Promise.all([
      prisma.task.findMany({ where: { userId }, include: { subtasks: true } }),
      prisma.calendarEvent.findMany({ where: { userId } }),
      prisma.transaction.findMany({ where: { userId } }),
      prisma.budget.findMany({ where: { userId } }),
      prisma.habit.findMany({ where: { userId }, include: { logs: true } }),
      prisma.goal.findMany({ where: { userId }, include: { milestones: true } }),
      prisma.workout.findMany({ where: { userId } }),
      prisma.healthRecord.findMany({ where: { userId } }),
    ]);

    return new NextResponse(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          user: { email: current.user.email, planTier: current.user.planTier },
          profile: current.profile,
          preferences: current.preferences,
          tasks,
          events,
          transactions,
          budgets,
          habits,
          goals,
          workouts,
          healthRecords,
        },
        null,
        2
      ),
      {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": 'attachment; filename="smartlife-export.json"',
        },
      }
    );
  }

  const sessions = await prisma.session.findMany({
    where: { userId: current.user.id, expiresAt: { gt: new Date() } },
    orderBy: { lastSeen: "desc" },
    select: {
      id: true,
      userAgent: true,
      ipAddress: true,
      createdAt: true,
      lastSeen: true,
    },
  });

  return NextResponse.json({
    user: {
      id: current.user.id,
      email: current.user.email,
      planTier: current.user.planTier,
      hasPassword: Boolean(current.user.passwordHash),
    },
    profile: current.profile,
    preferences: current.preferences,
    sessions,
    currentSessionId: current.sessionId,
  });
}

export async function PATCH(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const userId = current.user.id;

  if (body.action === "clear_sample_data") {
    await Promise.all([
      prisma.task.deleteMany({ where: { userId, isSample: true } }),
      prisma.calendarEvent.deleteMany({ where: { userId, isSample: true } }),
      prisma.transaction.deleteMany({ where: { userId, isSample: true } }),
      prisma.habit.deleteMany({ where: { userId, isSample: true } }),
      prisma.goal.deleteMany({ where: { userId, isSample: true } }),
      prisma.workout.deleteMany({ where: { userId, isSample: true } }),
      prisma.healthRecord.deleteMany({ where: { userId, isSample: true } }),
    ]);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "load_sample_data") {
    await seedSampleDataForUser(userId);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "revoke_session" && body.sessionId) {
    await prisma.session.deleteMany({
      where: { id: body.sessionId, userId },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "change_password") {
    const { currentPassword, newPassword } = body;
    if (!newPassword || String(newPassword).length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }
    if (current.user.passwordHash) {
      const ok = await verifyPassword(
        String(currentPassword ?? ""),
        current.user.passwordHash
      );
      if (!ok) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }
    }
    const passwordHash = await hashPassword(String(newPassword));
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
    return NextResponse.json({ ok: true });
  }

  // Update profile fields
  if (
    body.fullName !== undefined ||
    body.bio !== undefined ||
    body.occupation !== undefined ||
    body.location !== undefined ||
    body.weatherCity !== undefined ||
    body.avatarUrl !== undefined
  ) {
    await prisma.profile.upsert({
      where: { userId },
      update: {
        ...(body.fullName !== undefined ? { fullName: body.fullName } : {}),
        ...(body.bio !== undefined ? { bio: body.bio } : {}),
        ...(body.occupation !== undefined ? { occupation: body.occupation } : {}),
        ...(body.location !== undefined ? { location: body.location } : {}),
        ...(body.weatherCity !== undefined
          ? { weatherCity: body.weatherCity }
          : {}),
        ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl } : {}),
      },
      create: {
        userId,
        fullName: body.fullName || current.user.email.split("@")[0],
      },
    });
  }

  // Update preferences
  if (
    body.theme !== undefined ||
    body.currency !== undefined ||
    body.timezone !== undefined ||
    body.dateFormat !== undefined ||
    body.language !== undefined ||
    body.dashboardWidgets !== undefined ||
    body.notificationPrefs !== undefined ||
    body.privacyPrefs !== undefined
  ) {
    await prisma.userPreference.upsert({
      where: { userId },
      update: {
        ...(body.theme !== undefined ? { theme: body.theme } : {}),
        ...(body.currency !== undefined ? { currency: body.currency } : {}),
        ...(body.timezone !== undefined ? { timezone: body.timezone } : {}),
        ...(body.dateFormat !== undefined ? { dateFormat: body.dateFormat } : {}),
        ...(body.language !== undefined ? { language: body.language } : {}),
        ...(body.dashboardWidgets !== undefined
          ? { dashboardWidgets: body.dashboardWidgets }
          : {}),
        ...(body.notificationPrefs !== undefined
          ? { notificationPrefs: body.notificationPrefs }
          : {}),
        ...(body.privacyPrefs !== undefined
          ? { privacyPrefs: body.privacyPrefs }
          : {}),
      },
      create: { userId },
    });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await prisma.user.delete({ where: { id: current.user.id } });
  await destroyCurrentSession();
  return NextResponse.json({ ok: true });
}
