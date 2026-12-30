import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { transactionCreateSchema } from "@/lib/validations/schemas";
import { startOfMonth, format, subMonths } from "date-fns";

export async function GET(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const category = searchParams.get("category");
  const search = searchParams.get("q")?.trim();

  const userId = current.user.id;
  const now = new Date();
  const monthStart = startOfMonth(now);
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [allTransactions, filteredTransactions, budgets, financialGoals] =
    await Promise.all([
      prisma.transaction.findMany({
        where: { userId },
        orderBy: { date: "desc" },
      }),
      prisma.transaction.findMany({
        where: {
          userId,
          ...(type === "INCOME" || type === "EXPENSE" ? { type } : {}),
          ...(category ? { category } : {}),
          ...(search
            ? {
                OR: [
                  { description: { contains: search, mode: "insensitive" } },
                  { merchant: { contains: search, mode: "insensitive" } },
                  { category: { contains: search, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        orderBy: { date: "desc" },
      }),
      prisma.budget.findMany({
        where: { userId, month: currentMonth, year: currentYear },
      }),
      prisma.goal.findMany({
        where: { userId, category: "FINANCIAL" },
      }),
    ]);

  let totalIncomeAll = 0;
  let totalExpensesAll = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  const categoryTotals: Record<string, number> = {};

  for (const tx of allTransactions) {
    if (tx.type === "INCOME") {
      totalIncomeAll += tx.amount;
      if (tx.date >= monthStart) monthlyIncome += tx.amount;
    } else {
      totalExpensesAll += tx.amount;
      if (tx.date >= monthStart) {
        monthlyExpenses += tx.amount;
        categoryTotals[tx.category] =
          (categoryTotals[tx.category] ?? 0) + tx.amount;
      }
    }
  }

  // Last 6 months trend
  const monthlyTrendMap = new Map<
    string,
    { month: string; income: number; expenses: number; savings: number }
  >();
  for (let i = 5; i >= 0; i--) {
    const d = subMonths(now, i);
    const key = format(d, "yyyy-MM");
    monthlyTrendMap.set(key, {
      month: format(d, "MMM"),
      income: 0,
      expenses: 0,
      savings: 0,
    });
  }
  for (const tx of allTransactions) {
    const key = format(tx.date, "yyyy-MM");
    const bucket = monthlyTrendMap.get(key);
    if (bucket) {
      if (tx.type === "INCOME") bucket.income += tx.amount;
      else bucket.expenses += tx.amount;
      bucket.savings = Math.max(0, bucket.income - bucket.expenses);
    }
  }

  const categoryBreakdown = Object.entries(categoryTotals)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const budgetUtilization = budgets.map((b) => {
    const spent = categoryTotals[b.category] ?? 0;
    const pct = b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 100) : 0;
    return {
      ...b,
      spent,
      percentage: pct,
      isOverThreshold: pct >= b.alertThreshold,
    };
  });

  // Historical average monthly expense projection (transparently labeled)
  const activeMonths = Array.from(monthlyTrendMap.values()).filter(
    (m) => m.expenses > 0
  );
  const projectedNextMonthExpense =
    activeMonths.length > 0
      ? Math.round(
          activeMonths.reduce((s, m) => s + m.expenses, 0) / activeMonths.length
        )
      : 0;

  return NextResponse.json({
    transactions: filteredTransactions,
    summary: {
      loggedBalance: totalIncomeAll - totalExpensesAll,
      monthlyIncome,
      monthlyExpenses,
      monthlySavings: monthlyIncome - monthlyExpenses,
      savingsRate:
        monthlyIncome > 0
          ? Math.round(((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100)
          : 0,
      projectedNextMonthExpense,
    },
    charts: {
      monthlyTrend: Array.from(monthlyTrendMap.values()),
      categoryBreakdown,
    },
    budgets: budgetUtilization,
    financialGoals,
  });
}

export async function POST(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = transactionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid transaction payload",
        },
        { status: 400 }
      );
    }

    const txDate = parsed.data.date ? new Date(parsed.data.date) : new Date();

    const transaction = await prisma.transaction.create({
      data: {
        ...parsed.data,
        userId: current.user.id,
        date: txDate,
      },
    });

    // Check budget threshold alert
    if (transaction.type === "EXPENSE") {
      const m = txDate.getMonth() + 1;
      const y = txDate.getFullYear();
      const budget = await prisma.budget.findUnique({
        where: {
          userId_category_month_year: {
            userId: current.user.id,
            category: transaction.category,
            month: m,
            year: y,
          },
        },
      });
      if (budget) {
        const monthStart = new Date(y, m - 1, 1);
        const monthEnd = new Date(y, m, 0, 23, 59, 59);
        const agg = await prisma.transaction.aggregate({
          where: {
            userId: current.user.id,
            type: "EXPENSE",
            category: transaction.category,
            date: { gte: monthStart, lte: monthEnd },
          },
          _sum: { amount: true },
        });
        const spent = agg._sum.amount ?? 0;
        const pct = Math.round((spent / budget.monthlyLimit) * 100);
        if (pct >= budget.alertThreshold) {
          await prisma.notification.create({
            data: {
              userId: current.user.id,
              type: "BUDGET",
              title: `${transaction.category} budget alert (${pct}%)`,
              message: `Monthly spending in ${transaction.category} reached ${pct}% of your budget limit.`,
              actionUrl: "/dashboard/finance",
            },
          });
        }
      }
    }

    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    console.error("Create transaction error:", error);
    return NextResponse.json(
      { error: "Unable to create transaction." },
      { status: 500 }
    );
  }
}
