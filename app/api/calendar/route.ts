import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { eventCreateSchema } from "@/lib/validations/schemas";

export async function GET() {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const events = await prisma.calendarEvent.findMany({
    where: { userId: current.user.id },
    orderBy: { startTime: "asc" },
  });

  // Detect overlapping conflicts
  const conflicts: Array<{ eventA: string; eventB: string; startTime: string }> =
    [];
  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const a = events[i];
      const b = events[j];
      if (a.allDay || b.allDay) continue;
      if (a.startTime < b.endTime && b.startTime < a.endTime) {
        conflicts.push({
          eventA: a.title,
          eventB: b.title,
          startTime: a.startTime.toISOString(),
        });
      }
    }
  }

  return NextResponse.json({ events, conflicts });
}

export async function POST(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    // AI Smart Time-Block Suggestion preview or create
    if (body.action === "suggest_blocks") {
      const openTasks = await prisma.task.findMany({
        where: { userId: current.user.id, status: { not: "DONE" } },
        orderBy: [{ priority: "asc" }, { dueDate: "asc" }],
        take: 4,
      });

      const today = new Date();
      const existingToday = await prisma.calendarEvent.findMany({
        where: {
          userId: current.user.id,
          startTime: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0),
            lte: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59),
          },
        },
        orderBy: { startTime: "asc" },
      });

      let cursorHour = Math.max(9, today.getHours() + 1);
      const suggestions = openTasks.map((task) => {
        while (
          cursorHour < 20 &&
          existingToday.some((e) => {
            const sH = e.startTime.getHours();
            const eH = e.endTime.getHours() + (e.endTime.getMinutes() > 0 ? 1 : 0);
            return cursorHour >= sH && cursorHour < eH;
          })
        ) {
          cursorHour++;
        }
        const start = new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate(),
          Math.min(cursorHour, 20),
          0
        );
        const duration = task.estimatedMinutes ?? 60;
        const end = new Date(start.getTime() + duration * 60000);
        cursorHour += Math.ceil(duration / 60);

        return {
          title: `Focus: ${task.title}`,
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          category: task.category,
          color: "#6366F1",
          linkedTaskId: task.id,
          isTimeBlock: true,
        };
      });

      return NextResponse.json({ suggestions });
    }

    const parsed = eventCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid event payload" },
        { status: 400 }
      );
    }

    const startTime = new Date(parsed.data.startTime);
    const endTime = new Date(parsed.data.endTime);
    if (endTime <= startTime) {
      return NextResponse.json(
        { error: "End time must be after start time." },
        { status: 400 }
      );
    }

    const event = await prisma.calendarEvent.create({
      data: {
        ...parsed.data,
        userId: current.user.id,
        startTime,
        endTime,
      },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    console.error("Create event error:", error);
    return NextResponse.json(
      { error: "Unable to create event." },
      { status: 500 }
    );
  }
}
