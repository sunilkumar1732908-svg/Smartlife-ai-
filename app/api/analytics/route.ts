import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { subDays, format, startOfMonth, subMonths } from "date-fns";

export async function GET() {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = current.user.id;
  const now = new Date();
  const monthStart = startOfMonth(now);
  const prevMonthStart = startOfMonth(subMonths(now, 1));

  const [tasks, transactions, habits, habitLogs, goals, healthRecords, workouts] =
    await Promise.all([
      prisma.task.findMany({ where: { userId } }),
      prisma.transaction.findMany({ where: { userId } }),
      prisma.habit.findMany({ where: { userId } }),
      prisma.habitLog.findMany({
        where: {
          userId,
          date: { gte: format(subDays(now, 29), "yyyy-MM-dd") },
        },
      }),
      prisma.goal.findMany({ where: { userId } }),
      prisma.healthRecord.findMany({
        where: { userId },
        orderBy: { date: "asc" },
        take: 14,
      }),
      prisma.workout.findMany({ where: { userId } }),
    ]);

  const completedTasks = tasks.filter((t) => t.status === "DONE").length;
  const taskCompletionRate = tasks.length
    ? Math.round((completedTasks / tasks.length) * 100)
    : 0;

  let thisMonthIncome = 0;
  let thisMonthSpend = 0;
  let lastMonthSpend = 0;
  const thisMonthCat: Record<string, number> = {};
  const lastMonthCat: Record<string, number> = {};

  for (const tx of transactions) {
    if (tx.date >= monthStart) {
      if (tx.type === "INCOME") thisMonthIncome += tx.amount;
      else {
        thisMonthSpend += tx.amount;
        thisMonthCat[tx.category] = (thisMonthCat[tx.category] ?? 0) + tx.amount;
      }
    } else if (tx.date >= prevMonthStart && tx.date < monthStart && tx.type === "EXPENSE") {
      lastMonthSpend += tx.amount;
      lastMonthCat[tx.category] = (lastMonthCat[tx.category] ?? 0) + tx.amount;
    }
  }

  const savingsRate =
    thisMonthIncome > 0
      ? Math.round(((thisMonthIncome - thisMonthSpend) / thisMonthIncome) * 100)
      : 0;

  // Data-backed SmartLife AI Insights (strictly generated from actual stored DB values!)
  const insights: Array<{ category: string; message: string; metric: string }> = [];

  if (tasks.length > 0) {
    insights.push({
      category: "Productivity",
      message: `You completed ${completedTasks} of ${tasks.length} tracked tasks (${taskCompletionRate}% completion rate).`,
      metric: `${taskCompletionRate}%`,
    });
  }

  for (const [cat, currAmt] of Object.entries(thisMonthCat)) {
    const prevAmt = lastMonthCat[cat] ?? 0;
    if (prevAmt > 0 && currAmt > prevAmt) {
      const pctDiff = Math.round(((currAmt - prevAmt) / prevAmt) * 100);
      insights.push({
        category: "Finance",
        message: `Your ${cat} expenses increased by ${pctDiff}% compared with last month.`,
        metric: `+${pctDiff}%`,
      });
      break;
    }
  }

  if (habits.length > 0) {
    const topHabit = habits.slice().sort((a, b) => b.currentStreak - a.currentStreak)[0];
    if (topHabit && topHabit.currentStreak > 0) {
      insights.push({
        category: "Habits",
        message: `You maintained "${topHabit.title}" for ${topHabit.currentStreak} consecutive day${topHabit.currentStreak === 1 ? "" : "s"}.`,
        metric: `${topHabit.currentStreak}d`,
      });
    }
  }

  if (healthRecords.length > 0) {
    const avgSleep =
      healthRecords.reduce((s, r) => s + r.sleepHours, 0) / healthRecords.length;
    insights.push({
      category: "Health",
      message: `Your logged sleep averages ${avgSleep.toFixed(1)} hours across ${healthRecords.length} recorded days.`,
      metric: `${avgSleep.toFixed(1)}h`,
    });
  }

  // Daily 7-day combined activity chart
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = subDays(now, 6 - i);
    const key = format(d, "yyyy-MM-dd");
    const habitCheckins = habitLogs.filter((l) => l.date === key).length;
    const hr = healthRecords.find((r) => r.date === key);
    return {
      day: format(d, "EEE"),
      habitCheckins,
      sleepHours: hr?.sleepHours ?? 0,
      steps: hr?.steps ?? 0,
    };
  });

  return NextResponse.json({
    summary: {
      taskCompletionRate,
      completedTasks,
      totalTasks: tasks.length,
      thisMonthIncome,
      thisMonthSpend,
      lastMonthSpend,
      savingsRate,
      activeGoals: goals.filter((g) => g.status === "ACTIVE").length,
      completedGoals: goals.filter((g) => g.status === "COMPLETED").length,
      totalWorkouts: workouts.length,
      habitConsistency30d:
        habits.length > 0
          ? Math.min(
              100,
              Math.round((habitLogs.length / (habits.length * 30)) * 100)
            )
          : 0,
    },
    insights,
    charts: {
      last7Days,
      categorySpend: Object.entries(thisMonthCat).map(([name, value]) => ({
        name,
        value,
      })),
    },
  });
}
