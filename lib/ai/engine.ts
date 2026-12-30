import OpenAI from "openai";
import { prisma } from "@/lib/database/prisma";
import { formatCurrency } from "@/lib/utils/format";
import { startOfMonth, startOfDay, endOfDay } from "date-fns";

export interface ProposedAiAction {
  type: "CREATE_TASK" | "CREATE_EVENT" | "CREATE_TRANSACTION" | "CREATE_GOAL";
  summary: string;
  payload: Record<string, unknown>;
  status: "pending" | "executed" | "cancelled";
}

export async function getUserAiContext(userId: string) {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const [
    user,
    tasks,
    todayEvents,
    transactions,
    habits,
    goals,
    healthRecords,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true, preferences: true },
    }),
    prisma.task.findMany({
      where: { userId },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      take: 25,
    }),
    prisma.calendarEvent.findMany({
      where: { userId, startTime: { gte: todayStart, lte: todayEnd } },
      orderBy: { startTime: "asc" },
    }),
    prisma.transaction.findMany({
      where: { userId, date: { gte: monthStart } },
      orderBy: { date: "desc" },
    }),
    prisma.habit.findMany({
      where: { userId },
    }),
    prisma.goal.findMany({
      where: { userId },
    }),
    prisma.healthRecord.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: 7,
    }),
  ]);

  const currency = user?.preferences?.currency ?? "USD";
  const fullName = user?.profile?.fullName ?? "User";
  const monthlyIncome = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((s, t) => s + t.amount, 0);
  const monthlyExpenses = transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((s, t) => s + t.amount, 0);

  const categoryTotals: Record<string, number> = {};
  for (const t of transactions) {
    if (t.type === "EXPENSE") {
      categoryTotals[t.category] = (categoryTotals[t.category] ?? 0) + t.amount;
    }
  }

  return {
    fullName,
    currency,
    tasks,
    todayEvents,
    transactions,
    monthlyIncome,
    monthlyExpenses,
    categoryTotals,
    habits,
    goals,
    healthRecords,
  };
}

export function detectProposedAction(
  message: string,
  currency: string
): ProposedAiAction | null {
  const lower = message.toLowerCase();

  // Detect task creation intent
  if (
    /^(create|add|remind me to|make)\s+(a\s+)?task\b/i.test(message) ||
    lower.includes("add task:") ||
    lower.includes("create task:")
  ) {
    const cleaned = message
      .replace(/^(create|add|remind me to|make)\s+(a\s+)?task[:\s]*/i, "")
      .trim();
    const title = cleaned || "Focused Priority Task";
    return {
      type: "CREATE_TASK",
      summary: `Create task "${title}" with High priority for today`,
      payload: {
        title,
        priority: "HIGH",
        category: "Productivity",
        dueDate: new Date().toISOString(),
        estimatedMinutes: 45,
      },
      status: "pending",
    };
  }

  // Detect expense/income logging intent
  const spendMatch = message.match(
    /(?:log|add|spent|expense)\s+(?:[$₹€£])?(\d+(?:\.\d{1,2})?)\s+(?:on|for)\s+([a-zA-Z0-9\s]+)/i
  );
  if (spendMatch) {
    const amount = Number(spendMatch[1]);
    const desc = spendMatch[2].trim();
    const cat = /food|coffee|lunch|dinner|grocer/i.test(desc)
      ? "Food"
      : /uber|taxi|train|bus|fuel|transport/i.test(desc)
      ? "Transportation"
      : /bill|internet|electric/i.test(desc)
      ? "Bills"
      : "Other";
    return {
      type: "CREATE_TRANSACTION",
      summary: `Log EXPENSE of ${formatCurrency(amount, currency)} in ${cat} ("${desc}")`,
      payload: {
        type: "EXPENSE",
        amount,
        category: cat,
        description: desc,
        paymentMethod: "Card",
      },
      status: "pending",
    };
  }

  // Detect calendar block intent
  if (
    /schedule|time block|block\s+\d+|book\s+meeting/i.test(lower) &&
    !lower.includes("suggest")
  ) {
    const start = new Date();
    start.setHours(Math.min(20, start.getHours() + 1), 0, 0, 0);
    const end = new Date(start.getTime() + 60 * 60000);
    return {
      type: "CREATE_EVENT",
      summary: `Schedule 60-minute Focus Block today at ${start.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })}`,
      payload: {
        title: "AI Focus Time Block",
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        category: "Deep Work",
        color: "#6366F1",
        isTimeBlock: true,
      },
      status: "pending",
    };
  }

  return null;
}

export function buildLocalGroundedReply(
  prompt: string,
  ctx: Awaited<ReturnType<typeof getUserAiContext>>,
  attachmentSummary?: string
): string {
  const lower = prompt.toLowerCase();
  const openTasks = ctx.tasks.filter((t) => t.status !== "DONE");
  const doneTasks = ctx.tasks.filter((t) => t.status === "DONE");
  const sortedCats = Object.entries(ctx.categoryTotals).sort(
    (a, b) => b[1] - a[1]
  );

  const lines: string[] = [];

  if (attachmentSummary) {
    lines.push(
      `### Attached File Analysis\n${attachmentSummary}\n`
    );
  }

  if (lower.includes("spend") || lower.includes("expense") || lower.includes("finance") || lower.includes("saving")) {
    const net = ctx.monthlyIncome - ctx.monthlyExpenses;
    lines.push(
      `### Monthly Financial Snapshot (${ctx.currency})`,
      `- **Logged Monthly Income:** ${formatCurrency(ctx.monthlyIncome, ctx.currency)}`,
      `- **Logged Monthly Expenses:** ${formatCurrency(ctx.monthlyExpenses, ctx.currency)}`,
      `- **Net Monthly Cash Flow:** ${formatCurrency(net, ctx.currency)}`,
      sortedCats.length > 0
        ? `- **Top Expense Category:** ${sortedCats[0][0]} (${formatCurrency(sortedCats[0][1], ctx.currency)})`
        : `- **Top Expense Category:** No monthly expenses logged yet.`
    );
    if (ctx.goals.filter((g) => g.category === "FINANCIAL").length > 0) {
      const g = ctx.goals.filter((x) => x.category === "FINANCIAL")[0];
      lines.push(
        `\n**Savings Goal Check:** "${g.title}" is at **${g.currentValue.toLocaleString()} / ${g.targetValue.toLocaleString()} ${g.unit}** (${Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100)}%).`
      );
    }
    lines.push(
      `\n> *Note: Running in built-in SmartLife local intelligence mode. Configure \`OPENAI_API_KEY\` on the server for live GPT-4o conversational reasoning.*`
    );
    return lines.join("\n");
  }

  if (lower.includes("workout") || lower.includes("fitness") || lower.includes("health")) {
    const latest = ctx.healthRecords[0];
    lines.push(
      `### Weekly Workout & Wellness Plan`,
      latest
        ? `Based on your latest log (${latest.steps.toLocaleString()} steps, ${latest.sleepHours}h sleep):`
        : `Here is a balanced 4-day structure tailored to general wellness:`,
      `- **Monday:** Upper Body Strength (45m) + 10m core`,
      `- **Wednesday:** Zone 2 Cardio Run or Cycling (40m)`,
      `- **Friday:** Lower Body Compound Strength (45m)`,
      `- **Sunday:** Active Recovery Walk & Mobility (30m)`,
      `\n*Wellness guidance only — adjust loads to your fitness level; not medical advice.*`
    );
    return lines.join("\n");
  }

  if (lower.includes("plan my day") || lower.includes("routine") || lower.includes("schedule")) {
    lines.push(`### Smart Daily Plan for ${ctx.fullName}`);
    if (ctx.todayEvents.length > 0) {
      lines.push(`**Scheduled Calendar Events Today:**`);
      ctx.todayEvents.forEach((ev) => {
        lines.push(
          `- ${new Date(ev.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} — **${ev.title}** (${ev.category})`
        );
      });
    } else {
      lines.push(`You currently have an open calendar today.`);
    }
    if (openTasks.length > 0) {
      lines.push(`\n**Top Priority Tasks to Tackle:**`);
      openTasks.slice(0, 4).forEach((t, i) => {
        lines.push(`${i + 1}. **${t.title}** (${t.priority} • ${t.category})`);
      });
    } else {
      lines.push(`\nYou have zero pending tasks—great time to work on your active goals.`);
    }
    if (ctx.habits.length > 0) {
      lines.push(
        `\n**Habit Focus:** Protect your ${Math.max(...ctx.habits.map((h) => h.currentStreak), 0)}-day streak by checking off today's ${ctx.habits.length} habits.`
      );
    }
    return lines.join("\n");
  }

  if (lower.includes("productiv") || lower.includes("task")) {
    const rate = ctx.tasks.length
      ? Math.round((doneTasks.length / ctx.tasks.length) * 100)
      : 0;
    lines.push(
      `### Productivity & Task Analysis`,
      `- **Completion Rate:** ${rate}% (${doneTasks.length} of ${ctx.tasks.length} tasks completed)`,
      `- **Open Queue:** ${openTasks.length} task(s) remaining`,
      openTasks[0]
        ? `- **Next Recommended Action:** Start with **${openTasks[0].title}** (${openTasks[0].priority} priority).`
        : `- **Status:** All caught up!`
    );
    return lines.join("\n");
  }

  // General grounded summary
  lines.push(
    `Here is your live SmartLife OS summary, **${ctx.fullName}**:`,
    `- **Tasks:** ${openTasks.length} open, ${doneTasks.length} completed`,
    `- **Today's Events:** ${ctx.todayEvents.length} scheduled`,
    `- **Monthly Cash Flow:** Income ${formatCurrency(ctx.monthlyIncome, ctx.currency)} • Expenses ${formatCurrency(ctx.monthlyExpenses, ctx.currency)}`,
    `- **Active Goals:** ${ctx.goals.filter((g) => g.status === "ACTIVE").length}`,
    `\nTry asking me to **"Plan my day"**, **"Analyze my monthly expenses"**, **"Create a task: Review Q1 budget"**, or **"Log 25 on coffee"**.`
  );
  return lines.join("\n");
}

export async function generateOpenAiStream(
  prompt: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
  ctx: Awaited<ReturnType<typeof getUserAiContext>>,
  attachmentSummary?: string
) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const openai = new OpenAI({ apiKey });
  const systemContext = `You are SmartLife AI, an elite personal life operating system assistant.
You ONLY have access to the authenticated user's verified database summary below. Never fabricate bank balances or medical diagnoses.
User: ${ctx.fullName} | Currency: ${ctx.currency}
Open Tasks (${ctx.tasks.filter((t) => t.status !== "DONE").length}): ${ctx.tasks
    .filter((t) => t.status !== "DONE")
    .slice(0, 8)
    .map((t) => `[${t.priority}] ${t.title}`)
    .join("; ")}
Today's Events (${ctx.todayEvents.length}): ${ctx.todayEvents
    .map((e) => `${e.title} at ${e.startTime.toISOString()}`)
    .join("; ")}
Monthly Income: ${ctx.monthlyIncome} ${ctx.currency} | Monthly Expenses: ${ctx.monthlyExpenses} ${ctx.currency}
Habits (${ctx.habits.length}): ${ctx.habits
    .map((h) => `${h.title} (${h.currentStreak}d streak)`)
    .join("; ")}
Goals (${ctx.goals.length}): ${ctx.goals
    .map((g) => `${g.title}: ${g.currentValue}/${g.targetValue} ${g.unit}`)
    .join("; ")}
${attachmentSummary ? `\nUser attached file excerpt:\n${attachmentSummary}` : ""}`;

  const stream = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    stream: true,
    messages: [
      { role: "system", content: systemContext },
      ...history.slice(-10),
      { role: "user", content: prompt },
    ],
  });

  return stream;
}
