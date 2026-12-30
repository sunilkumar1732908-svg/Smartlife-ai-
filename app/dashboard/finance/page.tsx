"use client";

import React, { useEffect, useState } from "react";
import {
  Wallet,
  Plus,
  Search,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Sparkles,
  Trash2,
  AlertCircle,
  Target,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/utils/format";
import { useToast } from "@/components/providers/toast-provider";

const EXPENSE_CATEGORIES = [
  "Food",
  "Transportation",
  "Shopping",
  "Rent",
  "Bills",
  "Entertainment",
  "Healthcare",
  "Education",
  "Investment",
  "Other",
];

const INCOME_CATEGORIES = ["Salary", "Freelance", "Dividend", "Bonus", "Other"];

const PIE_COLORS = [
  "#6366F1",
  "#06B6D4",
  "#10B981",
  "#8B5CF6",
  "#F59E0B",
  "#EF4444",
  "#3B82F6",
];

interface TransactionItem {
  id: string;
  type: "INCOME" | "EXPENSE";
  amount: number;
  category: string;
  description: string;
  merchant?: string | null;
  paymentMethod: string;
  date: string;
  isRecurring: boolean;
  isSample: boolean;
}

interface BudgetItem {
  id: string;
  category: string;
  monthlyLimit: number;
  alertThreshold: number;
  spent: number;
  percentage: number;
  isOverThreshold: boolean;
}

interface FinanceResponse {
  transactions: TransactionItem[];
  summary: {
    loggedBalance: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    monthlySavings: number;
    savingsRate: number;
    projectedNextMonthExpense: number;
  };
  charts: {
    monthlyTrend: Array<{
      month: string;
      income: number;
      expenses: number;
      savings: number;
    }>;
    categoryBreakdown: Array<{ name: string; value: number }>;
  };
  budgets: BudgetItem[];
  financialGoals: Array<{
    id: string;
    title: string;
    currentValue: number;
    targetValue: number;
    unit: string;
  }>;
}

export default function FinancePage() {
  const { toast } = useToast();
  const [data, setData] = useState<FinanceResponse | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(true);

  const [typeFilter, setTypeFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txType, setTxType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  const [merchant, setMerchant] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Card");
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));
  const [isRecurring, setIsRecurring] = useState(false);
  const [savingTx, setSavingTx] = useState(false);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetCategory, setBudgetCategory] = useState("Food");
  const [budgetLimit, setBudgetLimit] = useState("500");
  const [budgetAlert, setBudgetAlert] = useState("80");

  const loadFinance = async () => {
    try {
      const params = new URLSearchParams();
      if (typeFilter !== "ALL") params.set("type", typeFilter);
      if (categoryFilter !== "ALL") params.set("category", categoryFilter);
      if (search.trim()) params.set("q", search.trim());

      const [finRes, meRes] = await Promise.all([
        fetch(`/api/finance/transactions?${params.toString()}`),
        fetch("/api/auth/me"),
      ]);
      if (finRes.ok) {
        setData(await finRes.json());
      }
      if (meRes.ok) {
        const me = await meRes.json();
        setCurrency(me.preferences?.currency ?? "USD");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter, categoryFilter, search]);

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTx(true);
    try {
      const res = await fetch("/api/finance/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: txType,
          amount: Number(amount),
          category,
          description,
          merchant: merchant || null,
          paymentMethod,
          date: new Date(txDate).toISOString(),
          isRecurring,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        toast({ type: "error", title: err.error ?? "Failed to save" });
        return;
      }
      toast({ type: "success", title: "Transaction recorded" });
      setTxModalOpen(false);
      setAmount("");
      setDescription("");
      setMerchant("");
      loadFinance();
    } finally {
      setSavingTx(false);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    const res = await fetch(`/api/finance/transactions/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ type: "info", title: "Transaction removed" });
      loadFinance();
    }
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date();
    const res = await fetch("/api/finance/budgets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: budgetCategory,
        monthlyLimit: Number(budgetLimit),
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        alertThreshold: Number(budgetAlert),
      }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Monthly budget saved" });
      setBudgetModalOpen(false);
      loadFinance();
    }
  };

  if (loading || !data) {
    return <div className="h-72 rounded-2xl bg-white/5 animate-pulse" />;
  }

  const topCategory = data.charts.categoryBreakdown[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Personal Finance Manager
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Balances reflect your logged ledger entries (not live external bank
            feeds).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setBudgetModalOpen(true)}
          >
            Set Category Budget
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setTxType("EXPENSE");
              setCategory("Food");
              setTxModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Net Logged Balance</span>
            <Wallet className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold mt-2">
            <AnimatedCounter
              value={data.summary.loggedBalance}
              formatter={(n) => formatCurrency(n, currency)}
            />
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Monthly Income</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold mt-2 text-emerald-400">
            <AnimatedCounter
              value={data.summary.monthlyIncome}
              formatter={(n) => formatCurrency(n, currency)}
            />
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Monthly Expenses</span>
            <TrendingDown className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-bold mt-2 text-rose-400">
            <AnimatedCounter
              value={data.summary.monthlyExpenses}
              formatter={(n) => formatCurrency(n, currency)}
            />
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Monthly Savings ({data.summary.savingsRate}%)</span>
            <PiggyBank className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-bold mt-2 text-cyan-400">
            <AnimatedCounter
              value={data.summary.monthlySavings}
              formatter={(n) => formatCurrency(n, currency)}
            />
          </p>
        </GlassCard>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <GlassCard className="lg:col-span-2">
          <h2 className="text-sm font-bold mb-4">
            6-Month Income vs Expenses & Savings
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.charts.monthlyTrend}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.12)"
                />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111827",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.18}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#EF4444"
                  fill="#EF4444"
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard>
          <h2 className="text-sm font-bold mb-4">Monthly Category Mix</h2>
          {data.charts.categoryBreakdown.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-16 text-center">
              Log expenses this month to visualize category mix.
            </p>
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.charts.categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={42}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {data.charts.categoryBreakdown.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#111827",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 mt-2">
                {data.charts.categoryBreakdown.slice(0, 4).map((c, idx) => (
                  <div
                    key={c.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            PIE_COLORS[idx % PIE_COLORS.length],
                        }}
                      />
                      {c.name}
                    </span>
                    <span className="tabular-nums font-medium">
                      {formatCurrency(c.value, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </GlassCard>
      </div>

      {/* Budgets & AI Financial Intelligence */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold">Monthly Category Budgets</h2>
            <button
              type="button"
              onClick={() => setBudgetModalOpen(true)}
              className="text-xs text-cyan-400 hover:underline"
            >
              + Configure
            </button>
          </div>
          {data.budgets.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No monthly budgets set yet.
            </p>
          ) : (
            <div className="space-y-3.5">
              {data.budgets.map((b) => (
                <div key={b.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold flex items-center gap-1.5">
                      {b.category}
                      {b.isOverThreshold && (
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                      )}
                    </span>
                    <span className="tabular-nums text-[var(--text-muted)]">
                      {formatCurrency(b.spent, currency)} /{" "}
                      {formatCurrency(b.monthlyLimit, currency)} ({b.percentage}
                      %)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        b.percentage >= 100
                          ? "bg-rose-500"
                          : b.isOverThreshold
                          ? "bg-amber-400"
                          : "bg-emerald-400"
                      }`}
                      style={{ width: `${Math.min(100, b.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold">AI Financial Intelligence</h2>
          </div>
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <p className="font-semibold text-[var(--text-primary)]">
                Spending Pattern Analysis
              </p>
              <p className="text-[var(--text-muted)] mt-1">
                {topCategory
                  ? `Your highest expense category this month is ${topCategory.name} at ${formatCurrency(topCategory.value, currency)}.`
                  : "Add expense entries this month to unlock category insights."}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <p className="font-semibold text-[var(--text-primary)]">
                Estimated Next-Month Expense Forecast
              </p>
              <p className="text-[var(--text-muted)] mt-1">
                Based on your historical logged average, projected baseline
                spending is{" "}
                <strong className="text-cyan-400 tabular-nums">
                  {formatCurrency(
                    data.summary.projectedNextMonthExpense,
                    currency
                  )}
                </strong>{" "}
                (estimate only, not a verified bank projection).
              </p>
            </div>
            {data.financialGoals.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-indigo-400" />
                  <span>{data.financialGoals[0].title}</span>
                </span>
                <span className="tabular-nums font-semibold">
                  {Math.round(
                    (data.financialGoals[0].currentValue /
                      Math.max(1, data.financialGoals[0].targetValue)) *
                      100
                  )}
                  %
                </span>
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Transaction History */}
      <GlassCard>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-bold">Transaction History</h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search merchant or note..."
                className="h-9 pl-8 pr-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
            >
              <option value="ALL">All Types</option>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expenses</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
            >
              <option value="ALL">All Categories</option>
              {[...EXPENSE_CATEGORIES, "Salary", "Freelance"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {data.transactions.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No transactions found"
            description="Record income or expenses to track net cash flow and category budgets."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Description</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Method</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {data.transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-3">
                      <p className="font-medium flex items-center gap-2">
                        {tx.description}
                        {tx.isSample && <Badge tone="neutral">Sample</Badge>}
                      </p>
                      {tx.merchant && (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {tx.merchant}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <Badge tone="indigo">{tx.category}</Badge>
                    </td>
                    <td className="py-3 px-3 text-[var(--text-muted)]">
                      {tx.paymentMethod}
                    </td>
                    <td className="py-3 px-3 font-mono text-[var(--text-muted)]">
                      {new Date(tx.date).toLocaleDateString()}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-semibold tabular-nums ${
                        tx.type === "INCOME"
                          ? "text-emerald-400"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {tx.type === "INCOME" ? "+" : "-"}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteTransaction(tx.id)}
                        aria-label="Delete transaction"
                        className="p-1.5 rounded-lg hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* Add Transaction Modal */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title="Record Transaction"
      >
        <form onSubmit={handleAddTransaction} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(["EXPENSE", "INCOME"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTxType(t);
                  setCategory(t === "EXPENSE" ? "Food" : "Salary");
                }}
                className={`h-10 rounded-xl text-xs font-semibold border cursor-pointer ${
                  txType === t
                    ? "bg-indigo-500 border-indigo-500 text-white"
                    : "bg-[var(--bg-primary)] border-[var(--border-subtle)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Amount ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
              >
                {(txType === "EXPENSE"
                  ? EXPENSE_CATEGORIES
                  : INCOME_CATEGORIES
                ).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Description
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Weekly groceries"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Merchant</label>
              <input
                type="text"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder="Optional"
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              >
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Auto Debit">Auto Debit</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="accent-indigo-500"
            />
            <span>Recurring monthly transaction</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setTxModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={savingTx}>
              Save Transaction
            </Button>
          </div>
        </form>
      </Modal>

      {/* Budget Modal */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title="Configure Monthly Category Budget"
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <select
              value={budgetCategory}
              onChange={(e) => setBudgetCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Monthly Limit ({currency})
              </label>
              <input
                type="number"
                required
                min={1}
                value={budgetLimit}
                onChange={(e) => setBudgetLimit(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Alert Threshold (%)
              </label>
              <input
                type="number"
                required
                min={10}
                max={100}
                value={budgetAlert}
                onChange={(e) => setBudgetAlert(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setBudgetModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save Budget</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
