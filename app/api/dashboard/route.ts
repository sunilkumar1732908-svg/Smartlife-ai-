import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { startOfDay, endOfDay, startOfMonth, subDays, format } from "date-fns";

async function fetchCityWeather(city: string) {
  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        city
      )}&count=1&language=en&format=json`,
      { next: { revalidate: 1800 } }
    );
    if (!geoRes.ok) return null;
    const geoData = (await geoRes.json()) as {
      results?: Array<{
        latitude: number;
        longitude: number;
        name: string;
        country?: string;
      }>;
    };
    const place = geoData.results?.[0];
    if (!place) return null;

    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code`,
      { next: { revalidate: 900 } }
    );
    if (!weatherRes.ok) return null;
    const w = (await weatherRes.json()) as {
      current?: { temperature_2m?: number; weather_code?: number };
    };
    if (typeof w.current?.temperature_2m !== "number") return null;

    return {
      configured: true,
      city: place.name,
      country: place.country ?? "",
      temperatureC: Math.round(w.current.temperature_2m),
      weatherCode: w.current.weather_code ?? 0,
    };
  } catch {
    return null;
  }
}

export async function GET() {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = current.user.id;
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);
  const todayKey = format(now, "yyyy-MM-dd");

  const [
    transactions,
    tasks,
    todayEvents,
    habits,
    habitLogsToday,
    goals,
    healthRecords,
    budgets,
  ] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      orderBy: { date: "desc" },
    }),
    prisma.task.findMany({
      where: { userId },
      include: { subtasks: true },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
    }),
    prisma.calendarEvent.findMany({
      where: {
        userId,
        startTime: { gte: todayStart, lte: todayEnd },
      },
      orderBy: { startTime: "asc" },
    }),
    prisma.habit.findMany({
      where: { userId },
      include: {
        logs: {
          where: { date: { gte: format(subDays(now, 6), "yyyy-MM-dd") } },
        },
      },
    }),
    prisma.habitLog.findMany({
      where: { userId, date: todayKey, completed: true },
    }),
    prisma.goal.findMany({
      where: { userId },
      include: { milestones: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.healthRecord.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: 7,
    }),
    prisma.budget.findMany({
      where: {
        userId,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      },
    }),
  ]);

  let totalIncomeAll = 0;
  let totalExpenseAll = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  const categorySpend: Record<string, number> = {};

  for (const tx of transactions) {
    if (tx.type === "INCOME") {
      totalIncomeAll += tx.amount;
      if (tx.date >= monthStart) monthlyIncome += tx.amount;
    } else {
      totalExpenseAll += tx.amount;
      if (tx.date >= monthStart) {
        monthlyExpenses += tx.amount;
        categorySpend[tx.category] =
          (categorySpend[tx.category] ?? 0) + tx.amount;
      }
    }
  }

  const totalBalance = totalIncomeAll - totalExpenseAll;
  const tasksCompleted = tasks.filter((t) => t.status === "DONE").length;
  const upcomingTasks = tasks.filter((t) => t.status !== "DONE").slice(0, 6);
  const overdueTasks = tasks.filter(
    (t) => t.status !== "DONE" && t.dueDate && new Date(t.dueDate) < todayStart
  );
  const activeGoals = goals.filter((g) => g.status === "ACTIVE");
  const maxHabitStreak = habits.reduce(
    (max, h) => Math.max(max, h.currentStreak),
    0
  );

  // Weekly productivity series (last 7 days)
  const weeklyProductivity = Array.from({ length: 7 }).map((_, i) => {
    const day = subDays(now, 6 - i);
    const label = format(day, "EEE");
    const dayStart = startOfDay(day);
    const dayEnd = endOfDay(day);
    const completed = tasks.filter(
      (t) =>
        t.status === "DONE" &&
        t.completedAt &&
        t.completedAt >= dayStart &&
        t.completedAt <= dayEnd
    ).length;
    const scheduled = tasks.filter(
      (t) => t.dueDate && t.dueDate >= dayStart && t.dueDate <= dayEnd
    ).length;
    return { day: label, completed, scheduled };
  });

  // Financial overview chart (last 6 months or grouped)
  const financialSeriesMap = new Map<
    string,
    { label: string; income: number; expenses: number }
  >();
  for (let i = 3; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = format(d, "yyyy-MM");
    financialSeriesMap.set(key, {
      label: format(d, "MMM"),
      income: 0,
      expenses: 0,
    });
  }
  for (const tx of transactions) {
    const key = format(tx.date, "yyyy-MM");
    const bucket = financialSeriesMap.get(key);
    if (bucket) {
      if (tx.type === "INCOME") bucket.income += tx.amount;
      else bucket.expenses += tx.amount;
    }
  }
  const financialOverview = Array.from(financialSeriesMap.values());

  // Build data-grounded AI daily recommendations
  const recommendations: Array<{
    title: string;
    detail: string;
    href: string;
    tone: "indigo" | "cyan" | "emerald" | "amber";
  }> = [];

  if (overdueTasks.length > 0) {
    recommendations.push({
      title: `${overdueTasks.length} overdue task${overdueTasks.length > 1 ? "s" : ""} need triage`,
      detail: `Prioritize "${overdueTasks[0].title}" or reschedule it in Smart Calendar.`,
      href: "/dashboard/tasks",
      tone: "amber",
    });
  }

  const budgetWarnings = budgets.filter((b) => {
    const spent = categorySpend[b.category] ?? 0;
    return b.monthlyLimit > 0 && (spent / b.monthlyLimit) * 100 >= b.alertThreshold;
  });
  if (budgetWarnings.length > 0) {
    const bw = budgetWarnings[0];
    const pct = Math.round(((categorySpend[bw.category] ?? 0) / bw.monthlyLimit) * 100);
    recommendations.push({
      title: `${bw.category} budget at ${pct}%`,
      detail: `You've used ${pct}% of your monthly ${bw.category} limit.`,
      href: "/dashboard/finance",
      tone: "amber",
    });
  }

  const unloggedHabits = habits.length - habitLogsToday.length;
  if (habits.length > 0 && unloggedHabits > 0) {
    recommendations.push({
      title: `${unloggedHabits} daily habit${unloggedHabits > 1 ? "s" : ""} remaining today`,
      detail: "Complete your daily check-ins to protect your active streaks.",
      href: "/dashboard/habits",
      tone: "emerald",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      title: "Generate your personalized daily briefing",
      detail:
        "Ask SmartLife AI to organize your time blocks or audit this month's cash flow.",
      href: "/dashboard/assistant",
      tone: "cyan",
    });
  }

  const weatherCity = current.profile?.weatherCity?.trim();
  const weather = weatherCity
    ? (await fetchCityWeather(weatherCity)) ?? { configured: true, city: weatherCity, unavailable: true }
    : { configured: false };

  const hasSampleData =
    tasks.some((t) => t.isSample) ||
    transactions.some((t) => t.isSample) ||
    habits.some((h) => h.isSample);

  const aiSummary =
    tasks.length === 0 && transactions.length === 0
      ? "Your workspace is clean and ready. Add your first task, transaction, or habit—or ask SmartLife AI to build your plan."
      : `You have ${upcomingTasks.length} open task${upcomingTasks.length === 1 ? "" : "s"}, ${todayEvents.length} scheduled event${todayEvents.length === 1 ? "" : "s"} today, and ${habitLogsToday.length}/${habits.length} habits checked off so far.`;

  return NextResponse.json({
    profile: {
      fullName: current.profile?.fullName ?? current.user.email.split("@")[0],
      weatherCity: current.profile?.weatherCity ?? null,
    },
    preferences: {
      currency: current.preferences?.currency ?? "USD",
      timezone: current.preferences?.timezone ?? "UTC",
      dashboardWidgets: current.preferences?.dashboardWidgets ?? [
        "schedule",
        "transactions",
        "tasks",
        "productivity",
        "health",
        "habits",
        "finance",
        "ai_recommendations",
      ],
    },
    weather,
    hasSampleData,
    aiSummary,
    stats: {
      totalBalance,
      monthlyIncome,
      monthlyExpenses,
      tasksCompleted,
      totalTasks: tasks.length,
      activeGoals: activeGoals.length,
      currentHabitStreak: maxHabitStreak,
    },
    widgets: {
      todaySchedule: todayEvents,
      recentTransactions: transactions.slice(0, 6),
      upcomingTasks,
      weeklyProductivity,
      healthOverview: healthRecords.slice().reverse(),
      habitProgress: {
        totalHabits: habits.length,
        completedToday: habitLogsToday.length,
        habits: habits.map((h) => ({
          id: h.id,
          title: h.title,
          color: h.color,
          currentStreak: h.currentStreak,
          completedToday: habitLogsToday.some((l) => l.habitId === h.id),
        })),
      },
      financialOverview,
      aiRecommendations: recommendations,
    },
  });
}
