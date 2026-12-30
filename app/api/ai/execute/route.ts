import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import type { ProposedAiAction } from "@/lib/ai/engine";

export async function POST(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      messageId: string;
      decision: "approve" | "cancel";
    };

    const msg = await prisma.aIMessage.findFirst({
      where: { id: body.messageId },
      include: { conversation: true },
    });

    if (!msg || msg.conversation.userId !== current.user.id) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    const meta = (msg.metadata as { proposedAction?: ProposedAiAction } | null) ?? {};
    const action = meta.proposedAction;

    if (!action || action.status !== "pending") {
      return NextResponse.json(
        { error: "No pending action on this message." },
        { status: 400 }
      );
    }

    if (body.decision === "cancel") {
      await prisma.aIMessage.update({
        where: { id: msg.id },
        data: {
          metadata: {
            proposedAction: { ...action, status: "cancelled" },
          } as object,
        },
      });
      return NextResponse.json({ ok: true, status: "cancelled" });
    }

    const userId = current.user.id;
    let confirmationNote = "";

    if (action.type === "CREATE_TASK") {
      const created = await prisma.task.create({
        data: {
          userId,
          title: String(action.payload.title ?? "AI Task"),
          priority: "HIGH",
          category: String(action.payload.category ?? "Productivity"),
          dueDate: action.payload.dueDate
            ? new Date(String(action.payload.dueDate))
            : new Date(),
          estimatedMinutes: Number(action.payload.estimatedMinutes ?? 45),
        },
      });
      confirmationNote = `Confirmed: Created task "${created.title}".`;
    } else if (action.type === "CREATE_TRANSACTION") {
      const created = await prisma.transaction.create({
        data: {
          userId,
          type: action.payload.type === "INCOME" ? "INCOME" : "EXPENSE",
          amount: Number(action.payload.amount ?? 0),
          category: String(action.payload.category ?? "Other"),
          description: String(action.payload.description ?? "AI logged entry"),
          paymentMethod: String(action.payload.paymentMethod ?? "Card"),
        },
      });
      confirmationNote = `Confirmed: Logged ${created.type} of ${created.amount} in ${created.category}.`;
    } else if (action.type === "CREATE_EVENT") {
      const created = await prisma.calendarEvent.create({
        data: {
          userId,
          title: String(action.payload.title ?? "AI Focus Block"),
          startTime: new Date(String(action.payload.startTime)),
          endTime: new Date(String(action.payload.endTime)),
          category: String(action.payload.category ?? "Deep Work"),
          color: String(action.payload.color ?? "#6366F1"),
          isTimeBlock: Boolean(action.payload.isTimeBlock ?? true),
        },
      });
      confirmationNote = `Confirmed: Scheduled "${created.title}".`;
    } else if (action.type === "CREATE_GOAL") {
      const created = await prisma.goal.create({
        data: {
          userId,
          title: String(action.payload.title ?? "AI Goal"),
          category: "PERSONAL_DEVELOPMENT",
          targetValue: Number(action.payload.targetValue ?? 100),
          unit: String(action.payload.unit ?? "%"),
        },
      });
      confirmationNote = `Confirmed: Created goal "${created.title}".`;
    }

    await prisma.aIMessage.update({
      where: { id: msg.id },
      data: {
        metadata: {
          proposedAction: { ...action, status: "executed" },
        } as object,
      },
    });

    return NextResponse.json({
      ok: true,
      status: "executed",
      confirmationNote,
    });
  } catch (error) {
    console.error("Execute AI action error:", error);
    return NextResponse.json(
      { error: "Failed to execute confirmed action." },
      { status: 500 }
    );
  }
}
