import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { taskCreateSchema } from "@/lib/validations/schemas";

export async function GET(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");
  const category = searchParams.get("category");
  const search = searchParams.get("q")?.trim();

  const tasks = await prisma.task.findMany({
    where: {
      userId: current.user.id,
      ...(status ? { status: status as "TODO" | "IN_PROGRESS" | "DONE" } : {}),
      ...(priority
        ? { priority: priority as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" }
        : {}),
      ...(category ? { category } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { subtasks: { orderBy: { createdAt: "asc" } } },
    orderBy: [{ orderIndex: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ tasks });
}

export async function POST(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = taskCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid task payload" },
        { status: 400 }
      );
    }

    const { subtasks, dueDate, ...rest } = parsed.data;
    const task = await prisma.task.create({
      data: {
        ...rest,
        userId: current.user.id,
        dueDate: dueDate ? new Date(dueDate) : null,
        completedAt: rest.status === "DONE" ? new Date() : null,
        subtasks: subtasks?.length
          ? {
              create: subtasks.map((title) => ({ title, completed: false })),
            }
          : undefined,
      },
      include: { subtasks: true },
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    console.error("Create task error:", error);
    return NextResponse.json(
      { error: "Unable to create task." },
      { status: 500 }
    );
  }
}
