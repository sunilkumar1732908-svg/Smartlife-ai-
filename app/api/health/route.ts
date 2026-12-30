import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import {
  healthRecordSchema,
  workoutCreateSchema,
} from "@/lib/validations/schemas";

export async function GET() {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = current.user.id;
  const [records, workouts] = await Promise.all([
    prisma.healthRecord.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: 30,
    }),
    prisma.workout.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: 30,
    }),
  ]);

  return NextResponse.json({
    records: records.slice().reverse(),
    workouts,
  });
}

export async function POST(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (body.kind === "workout") {
      const parsed = workoutCreateSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid workout" },
          { status: 400 }
        );
      }
      const workout = await prisma.workout.create({
        data: {
          ...parsed.data,
          userId: current.user.id,
          date: parsed.data.date ? new Date(parsed.data.date) : new Date(),
        },
      });
      return NextResponse.json({ workout }, { status: 201 });
    }

    const parsed = healthRecordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid health entry" },
        { status: 400 }
      );
    }

    const record = await prisma.healthRecord.upsert({
      where: {
        userId_date: {
          userId: current.user.id,
          date: parsed.data.date,
        },
      },
      update: { ...parsed.data },
      create: {
        ...parsed.data,
        userId: current.user.id,
      },
    });

    return NextResponse.json({ record });
  } catch (error) {
    console.error("Health POST error:", error);
    return NextResponse.json(
      { error: "Unable to save health data." },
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
  const workoutId = searchParams.get("workoutId");
  if (workoutId) {
    await prisma.workout.deleteMany({
      where: { id: workoutId, userId: current.user.id },
    });
  }
  return NextResponse.json({ ok: true });
}
