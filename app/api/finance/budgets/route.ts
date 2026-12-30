import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { budgetUpsertSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = budgetUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid budget payload" },
        { status: 400 }
      );
    }

    const { category, monthlyLimit, month, year, alertThreshold } = parsed.data;
    const budget = await prisma.budget.upsert({
      where: {
        userId_category_month_year: {
          userId: current.user.id,
          category,
          month,
          year,
        },
      },
      update: { monthlyLimit, alertThreshold },
      create: {
        userId: current.user.id,
        category,
        monthlyLimit,
        month,
        year,
        alertThreshold,
      },
    });

    return NextResponse.json({ budget });
  } catch (error) {
    console.error("Upsert budget error:", error);
    return NextResponse.json(
      { error: "Unable to save budget." },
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
    return NextResponse.json({ error: "Budget ID required" }, { status: 400 });
  }

  await prisma.budget.deleteMany({
    where: { id, userId: current.user.id },
  });

  return NextResponse.json({ ok: true });
}
