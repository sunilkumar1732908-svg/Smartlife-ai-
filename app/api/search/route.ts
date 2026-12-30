import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";

export async function GET(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";

  if (!q) {
    return NextResponse.json({ results: [] });
  }

  const userId = current.user.id;

  const [tasks, events, transactions, habits, goals, chats] = await Promise.all([
    prisma.task.findMany({
      where: {
        userId,
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { category: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 5,
      select: { id: true, title: true, status: true, category: true },
    }),
    prisma.calendarEvent.findMany({
      where: {
        userId,
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { category: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 5,
      select: { id: true, title: true, startTime: true, category: true },
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        OR: [
          { description: { contains: q, mode: "insensitive" } },
          { category: { contains: q, mode: "insensitive" } },
          { merchant: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 5,
      select: { id: true, description: true, amount: true, type: true, category: true },
    }),
    prisma.habit.findMany({
      where: {
        userId,
        title: { contains: q, mode: "insensitive" },
      },
      take: 5,
      select: { id: true, title: true, currentStreak: true },
    }),
    prisma.goal.findMany({
      where: {
        userId,
        title: { contains: q, mode: "insensitive" },
      },
      take: 5,
      select: { id: true, title: true, category: true, status: true },
    }),
    prisma.aIConversation.findMany({
      where: {
        userId,
        title: { contains: q, mode: "insensitive" },
      },
      take: 4,
      select: { id: true, title: true },
    }),
  ]);

  const results = [
    ...tasks.map((t) => ({
      id: t.id,
      type: "Task",
      title: t.title,
      subtitle: `${t.category} • ${t.status}`,
      href: "/dashboard/tasks",
    })),
    ...events.map((e) => ({
      id: e.id,
      type: "Calendar",
      title: e.title,
      subtitle: `${e.category} • ${new Date(e.startTime).toLocaleDateString()}`,
      href: "/dashboard/calendar",
    })),
    ...transactions.map((tr) => ({
      id: tr.id,
      type: "Finance",
      title: tr.description,
      subtitle: `${tr.type} • ${tr.category} • ${tr.amount}`,
      href: "/dashboard/finance",
    })),
    ...habits.map((h) => ({
      id: h.id,
      type: "Habit",
      title: h.title,
      subtitle: `${h.currentStreak} day streak`,
      href: "/dashboard/habits",
    })),
    ...goals.map((g) => ({
      id: g.id,
      type: "Goal",
      title: g.title,
      subtitle: `${g.category} • ${g.status}`,
      href: "/dashboard/goals",
    })),
    ...chats.map((c) => ({
      id: c.id,
      type: "AI Chat",
      title: c.title,
      subtitle: "Conversation history",
      href: `/dashboard/assistant?chat=${c.id}`,
    })),
  ];

  return NextResponse.json({ results });
}
