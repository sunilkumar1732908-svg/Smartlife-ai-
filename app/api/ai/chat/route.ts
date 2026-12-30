import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import {
  buildLocalGroundedReply,
  detectProposedAction,
  generateOpenAiStream,
  getUserAiContext,
} from "@/lib/ai/engine";

export async function POST(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      conversationId?: string;
      message?: string;
      attachment?: { name: string; content: string } | null;
    };

    const userMessage = body.message?.trim();
    if (!userMessage) {
      return NextResponse.json(
        { error: "Message cannot be empty" },
        { status: 400 }
      );
    }

    const userId = current.user.id;
    let conversationId = body.conversationId;

    if (conversationId) {
      const owned = await prisma.aIConversation.findFirst({
        where: { id: conversationId, userId },
      });
      if (!owned) conversationId = undefined;
    }

    if (!conversationId) {
      const conv = await prisma.aIConversation.create({
        data: {
          userId,
          title: userMessage.slice(0, 48),
        },
      });
      conversationId = conv.id;
    }

    await prisma.aIMessage.create({
      data: {
        conversationId,
        role: "user",
        content: userMessage,
        attachments: body.attachment
          ? [{ name: body.attachment.name, size: body.attachment.content.length }]
          : undefined,
      },
    });

    const historyRows = await prisma.aIMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      take: 14,
    });
    const history = historyRows
      .slice(0, -1)
      .map((m) => ({
        role: (m.role === "assistant" ? "assistant" : "user") as
          | "user"
          | "assistant",
        content: m.content,
      }));

    const ctx = await getUserAiContext(userId);
    const attachmentSummary = body.attachment
      ? `Attached "${body.attachment.name}":\n${body.attachment.content.slice(0, 1200)}`
      : undefined;

    const proposedAction = detectProposedAction(userMessage, ctx.currency);
    const openAiStream = await generateOpenAiStream(
      userMessage,
      history,
      ctx,
      attachmentSummary
    );

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        let fullText = "";
        try {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "meta",
                conversationId,
                proposedAction,
              })}\n\n`
            )
          );

          if (openAiStream) {
            for await (const chunk of openAiStream) {
              const delta = chunk.choices[0]?.delta?.content ?? "";
              if (delta) {
                fullText += delta;
                controller.enqueue(
                  encoder.encode(
                    `data: ${JSON.stringify({ type: "delta", text: delta })}\n\n`
                  )
                );
              }
            }
          } else {
            const reply = buildLocalGroundedReply(
              userMessage,
              ctx,
              attachmentSummary
            );
            const words = reply.split(/(\s+)/);
            for (const token of words) {
              fullText += token;
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ type: "delta", text: token })}\n\n`
                )
              );
              await new Promise((r) => setTimeout(r, 10));
            }
          }

          if (proposedAction) {
            fullText += `\n\n**Action Confirmation Required:** ${proposedAction.summary}. Use the confirmation card below to approve or cancel.`;
          }

          const savedAssistant = await prisma.aIMessage.create({
            data: {
              conversationId: conversationId!,
              role: "assistant",
              content: fullText,
              metadata: proposedAction
                ? ({ proposedAction } as object)
                : undefined,
            },
          });

          await prisma.aIConversation.update({
            where: { id: conversationId },
            data: { updatedAt: new Date() },
          });

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "done",
                messageId: savedAssistant.id,
              })}\n\n`
            )
          );
        } catch (err) {
          console.error("AI stream error:", err);
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "error",
                error: "AI response interrupted.",
              })}\n\n`
            )
          );
        } finally {
          controller.close();
        }
      },
    });

    return new NextResponse(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("AI chat POST error:", error);
    return NextResponse.json(
      { error: "Unable to process AI request." },
      { status: 500 }
    );
  }
}
