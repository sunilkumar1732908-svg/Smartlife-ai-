import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { habitCreateSchema } from "@/lib/validations/schemas";
import { subDays, format } from "date-fns";

async function recomputeHabitStreaks(habitId: string, userId: string) {
  const logs = await prisma.habitLog.findMany({
    where: { habitId, userId, completed: true },
    orderBy: { date: "desc" },
  });
  const set = new Set(logs.map((l) => l.date));
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const key = format(subDays(today, i), "yyyy-MM-dd");
    if (set.has(key)) {
      streak++;
    } else if (i === 0) {
      // Allow streak to continue if yesterday was logged and today hasn't been logged yet
      continue;
    } else {
      break;
    }
  }
  const habit = await prisma.habit.findUnique({ where: { id: habitId } });
  const bestStreak = Math.max(habit?.bestStreak ?? 0, streak);
  await prisma.habit.update({
    where: { id: habitId },
    data: { currentStreak: streak, bestStreak },
  });
}

export async function GET() {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = current.user.id;
  const since = format(subDays(new Date(), 89), "yyyy-MM-dd");

  const habits = await prisma.habit.findMany({
    where: { userId },
    include: {
      logs: {
        where: { date: { gte: since } },
        orderBy: { date: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ habits });
}

export async function POST(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    // Toggle check-in
    if (body.action === "toggle_log" && body.habitId && body.date) {
      const habit = await prisma.habit.findFirst({
        where: { id: body.habitId, userId: current.user.id },
      });
      if (!habit) {
        return NextResponse.json({ error: "Habit not found" }, { status: 404 });
      }
      const existing = await prisma.habitLog.findUnique({
        where: {
          habitId_date: {
            habitId: habit.id,
            date: String(body.date),
          },
        },
      });
      if (existing) {
        await prisma.habitLog.delete({ where: { id: existing.id } });
      } else {
        await prisma.habitLog.create({
          data: {
            habitId: habit.id,
            userId: current.user.id,
            date: String(body.date),
            completed: true,
          },
        });
      }
      await recomputeHabitStreaks(habit.id, current.user.id);
      return NextResponse.json({ ok: true });
    }

    const parsed = habitCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid habit payload" },
        { status: 400 }
      );
    }

    const habit = await prisma.habit.create({
      data: {
        ...parsed.data,
        userId: current.user.id,
      },
      include: { logs: true },
    });

    return NextResponse.json({ habit }, { status: 201 });
  } catch (error) {
    console.error("Habit POST error:", error);
    return NextResponse.json(
      { error: "Unable to process habit request." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Habit ID required" }, { status: 400 });
  }
  await prisma.habit.deleteMany({
    where: { id, userId: current.user.id },
  });
  return NextResponse.json({ ok: true });
}
