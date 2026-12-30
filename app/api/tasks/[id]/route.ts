import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { taskUpdateSchema } from "@/lib/validations/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.task.findFirst({
    where: { id, userId: current.user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const body = await request.json();

  // Handle subtask toggle/add if provided
  if (body.toggleSubtaskId) {
    const sub = await prisma.subtask.findFirst({
      where: { id: body.toggleSubtaskId, taskId: id },
    });
    if (sub) {
      await prisma.subtask.update({
        where: { id: sub.id },
        data: { completed: !sub.completed },
      });
    }
    const updated = await prisma.task.findUnique({
      where: { id },
      include: { subtasks: { orderBy: { createdAt: "asc" } } },
    });
    return NextResponse.json({ task: updated });
  }

  if (body.addSubtaskTitle) {
    await prisma.subtask.create({
      data: { taskId: id, title: String(body.addSubtaskTitle).slice(0, 160) },
    });
    const updated = await prisma.task.findUnique({
      where: { id },
      include: { subtasks: { orderBy: { createdAt: "asc" } } },
    });
    return NextResponse.json({ task: updated });
  }

  const parsed = taskUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid task update" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const task = await prisma.task.update({
    where: { id },
    data: {
      ...data,
      dueDate:
        data.dueDate === undefined
          ? undefined
          : data.dueDate
          ? new Date(data.dueDate)
          : null,
      completedAt:
        data.status === "DONE"
          ? new Date()
          : data.status
          ? null
          : undefined,
    },
    include: { subtasks: { orderBy: { createdAt: "asc" } } },
  });

  return NextResponse.json({ task });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await prisma.task.deleteMany({
    where: { id, userId: current.user.id },
  });

  if (deleted.count === 0) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
