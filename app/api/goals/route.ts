import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { goalCreateSchema } from "@/lib/validations/schemas";
import { addMonths } from "date-fns";

function buildAiGoalDraft(prompt: string, defaultCurrency: string) {
  // Parse numbers like 1,00,000 or 100000 or 5000 and months/weeks
  const cleanPrompt = prompt.trim();
  const numMatch = cleanPrompt.match(/[\d,]+(?:\.\d+)?/);
  const parsedAmount = numMatch
    ? Number(numMatch[0].replace(/,/g, ""))
    : 10000;

  const monthsMatch = cleanPrompt.match(/(\d+)\s*month/i);
  const weeksMatch = cleanPrompt.match(/(\d+)\s*week/i);
  const totalMonths = monthsMatch
    ? Math.max(1, Math.min(60, Number(monthsMatch[1])))
    : weeksMatch
    ? Math.max(1, Math.ceil(Number(weeksMatch[1]) / 4))
    : 12;

  const isFinancial =
    /save|saving|invest|debt|₹|\$|€|£|fund|money|budget|income/i.test(
      cleanPrompt
    );
  const isFitness = /run|weight|kg|lb|workout|marathon|fitness|muscle/i.test(
    cleanPrompt
  );

  const unit = cleanPrompt.includes("₹")
    ? "INR"
    : cleanPrompt.includes("€")
    ? "EUR"
    : cleanPrompt.includes("£")
    ? "GBP"
    : cleanPrompt.includes("$")
    ? "USD"
    : isFitness
    ? "km"
    : isFinancial
    ? defaultCurrency
    : "%";

  const targetValue = parsedAmount > 0 ? parsedAmount : 100;
  const monthlyTarget = Math.round((targetValue / totalMonths) * 100) / 100;
  const weeklyTarget = Math.round((targetValue / (totalMonths * 4.33)) * 100) / 100;

  const milestones = Array.from({ length: Math.min(totalMonths, 6) }).map(
    (_, idx) => {
      const stepCount = Math.min(totalMonths, 6);
      const fraction = (idx + 1) / stepCount;
      const monthOffset = Math.max(1, Math.round(fraction * totalMonths));
      const milestoneValue = Math.round(targetValue * fraction);
      return {
        title: `Month ${monthOffset}: Reach ${milestoneValue.toLocaleString()} ${unit}`,
        targetAmount: milestoneValue,
        dueDate: addMonths(new Date(), monthOffset).toISOString().slice(0, 10),
      };
    }
  );

  return {
    title: cleanPrompt.length > 80 ? cleanPrompt.slice(0, 80) : cleanPrompt,
    description: `AI-structured ${totalMonths}-month roadmap generated from: "${cleanPrompt}"`,
    category: isFinancial
      ? ("FINANCIAL" as const)
      : isFitness
      ? ("FITNESS" as const)
      : ("PERSONAL_DEVELOPMENT" as const),
    targetValue,
    unit,
    deadline: addMonths(new Date(), totalMonths).toISOString().slice(0, 10),
    monthlyTarget,
    weeklyTarget,
    actionSteps: [
      `Automate or schedule ${weeklyTarget.toLocaleString()} ${unit} progress every week.`,
      `Audit progress every Sunday inside SmartLife Analytics.`,
      `Trim low-priority commitments if weekly pace falls below 90%.`,
    ],
    milestones,
  };
}

export async function GET() {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const goals = await prisma.goal.findMany({
    where: { userId: current.user.id },
    include: { milestones: { orderBy: { orderIndex: "asc" } } },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ goals });
}

export async function POST(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (body.action === "ai_plan") {
      const prompt = String(body.prompt ?? "").trim();
      if (!prompt) {
        return NextResponse.json(
          { error: "Describe your goal first." },
          { status: 400 }
        );
      }
      const draft = buildAiGoalDraft(
        prompt,
        current.preferences?.currency ?? "USD"
      );
      return NextResponse.json({ draft });
    }

    const parsed = goalCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid goal payload" },
        { status: 400 }
      );
    }

    const { milestones, deadline, ...rest } = parsed.data;
    const goal = await prisma.goal.create({
      data: {
        ...rest,
        userId: current.user.id,
        deadline: deadline ? new Date(deadline) : null,
        status:
          rest.currentValue >= rest.targetValue ? "COMPLETED" : "ACTIVE",
        milestones: milestones?.length
          ? {
              create: milestones.map((m, idx) => ({
                title: m.title,
                targetAmount: m.targetAmount ?? null,
                dueDate: m.dueDate ? new Date(m.dueDate) : null,
                orderIndex: idx,
              })),
            }
          : undefined,
      },
      include: { milestones: { orderBy: { orderIndex: "asc" } } },
    });

    return NextResponse.json({ goal }, { status: 201 });
  } catch (error) {
    console.error("Goal POST error:", error);
    return NextResponse.json(
      { error: "Unable to create goal." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  if (body.toggleMilestoneId) {
    const ms = await prisma.goalMilestone.findFirst({
      where: { id: body.toggleMilestoneId },
      include: { goal: true },
    });
    if (!ms || ms.goal.userId !== current.user.id) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
    }
    await prisma.goalMilestone.update({
      where: { id: ms.id },
      data: { completed: !ms.completed },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.id) {
    const existing = await prisma.goal.findFirst({
      where: { id: body.id, userId: current.user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }
    const nextCurrent =
      typeof body.currentValue === "number"
        ? body.currentValue
        : existing.currentValue;
    const nextStatus =
      body.status ??
      (nextCurrent >= existing.targetValue ? "COMPLETED" : existing.status);

    const goal = await prisma.goal.update({
      where: { id: existing.id },
      data: {
        currentValue: nextCurrent,
        status: nextStatus,
      },
      include: { milestones: { orderBy: { orderIndex: "asc" } } },
    });
    return NextResponse.json({ goal });
  }

  return NextResponse.json({ error: "Invalid update" }, { status: 400 });
}

export async function DELETE(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (id) {
    await prisma.goal.deleteMany({
      where: { id, userId: current.user.id },
    });
  }
  return NextResponse.json({ ok: true });
}
