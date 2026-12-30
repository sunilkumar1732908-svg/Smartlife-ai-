"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Target,
  Flame,
  Sparkles,
  Calendar,
  ArrowUpRight,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  CloudSun,
  HeartPulse,
  CheckSquare,
  Plus,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  CartesianGrid,
} from "recharts";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { Modal } from "@/components/ui/modal";
import { formatCurrency, getGreeting } from "@/lib/utils/format";
import { useToast } from "@/components/providers/toast-provider";

const MOTIVATIONAL_QUOTES = [
  "Small daily systems compound into extraordinary life outcomes.",
  "Clarity precedes mastery. Focus on what moves the needle today.",
  "Consistency beats intensity—protect your streaks and energy.",
  "Every deliberate hour you block creates freedom tomorrow.",
];

const DEFAULT_WIDGET_ORDER = [
  "schedule",
  "tasks",
  "productivity",
  "finance",
  "transactions",
  "habits",
  "health",
  "ai_recommendations",
];

const WIDGET_LABELS: Record<string, string> = {
  schedule: "Today's Schedule",
  tasks: "Upcoming Tasks",
  productivity: "Weekly Productivity",
  finance: "Financial Overview",
  transactions: "Recent Transactions",
  habits: "Habit Progress",
  health: "Health Overview",
  ai_recommendations: "AI Daily Recommendations",
};

interface DashboardData {
  profile: { fullName: string; weatherCity: string | null };
  preferences: {
    currency: string;
    timezone: string;
    dashboardWidgets: string[];
  };
  weather: {
    configured: boolean;
    city?: string;
    country?: string;
    temperatureC?: number;
    unavailable?: boolean;
  };
  hasSampleData: boolean;
  aiSummary: string;
  stats: {
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    tasksCompleted: number;
    totalTasks: number;
    activeGoals: number;
    currentHabitStreak: number;
  };
  widgets: {
    todaySchedule: Array<{
      id: string;
      title: string;
      startTime: string;
      endTime: string;
      category: string;
      color: string;
    }>;
    recentTransactions: Array<{
      id: string;
      type: "INCOME" | "EXPENSE";
      amount: number;
      category: string;
      description: string;
      date: string;
      isSample: boolean;
    }>;
    upcomingTasks: Array<{
      id: string;
      title: string;
      priority: string;
      category: string;
      dueDate: string | null;
      status: string;
    }>;
    weeklyProductivity: Array<{
      day: string;
      completed: number;
      scheduled: number;
    }>;
    healthOverview: Array<{
      date: string;
      steps: number;
      sleepHours: number;
      waterMl: number;
    }>;
    habitProgress: {
      totalHabits: number;
      completedToday: number;
      habits: Array<{
        id: string;
        title: string;
        color: string;
        currentStreak: number;
        completedToday: boolean;
      }>;
    };
    financialOverview: Array<{
      label: string;
      income: number;
      expenses: number;
    }>;
    aiRecommendations: Array<{
      title: string;
      detail: string;
      href: string;
      tone: "indigo" | "cyan" | "emerald" | "amber";
    }>;
  };
}

export default function DashboardOverviewPage() {
  const { toast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [widgetOrder, setWidgetOrder] = useState<string[]>(DEFAULT_WIDGET_ORDER);
  const [nowInfo, setNowInfo] = useState({
    greeting: "Welcome",
    dateText: "",
    quote: MOTIVATIONAL_QUOTES[0],
  });

  const loadDashboard = async () => {
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const json = (await res.json()) as DashboardData;
        setData(json);
        if (Array.isArray(json.preferences.dashboardWidgets)) {
          setWidgetOrder(json.preferences.dashboardWidgets);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const now = new Date();
    const raf = requestAnimationFrame(() => {
      setNowInfo({
        greeting: getGreeting(now.getHours()),
        dateText: now.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
        quote: MOTIVATIONAL_QUOTES[now.getDate() % MOTIVATIONAL_QUOTES.length],
      });
    });
    loadDashboard();
    return () => cancelAnimationFrame(raf);
  }, []);

  const quickToggleTask = async (taskId: string) => {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DONE" }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Task marked complete" });
      loadDashboard();
    }
  };

  const moveWidget = (index: number, direction: -1 | 1) => {
    const next = [...widgetOrder];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setWidgetOrder(next);
  };

  const toggleWidget = (key: string) => {
    setWidgetOrder((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const saveLayout = async () => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dashboardWidgets: widgetOrder }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Dashboard layout saved" });
      setCustomizeOpen(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-3xl bg-white/5" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/5" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="h-64 rounded-2xl bg-white/5" />
          <div className="h-64 rounded-2xl bg-white/5" />
        </div>
      </div>
    );
  }

  const currency = data.preferences.currency;
  const latestHealth =
    data.widgets.healthOverview[data.widgets.healthOverview.length - 1];

  const renderWidget = (key: string) => {
    switch (key) {
      case "schedule":
        return (
          <GlassCard key={key} hover className="flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-bold">Today&apos;s Schedule</h2>
              </div>
              <Link
                href="/dashboard/calendar"
                className="text-xs text-cyan-400 hover:underline inline-flex items-center gap-1"
              >
                Calendar <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            {data.widgets.todaySchedule.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                No events scheduled for today. Use Smart Calendar to block focus
                time.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data.widgets.todaySchedule.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-secondary)]/70 border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-2.5 h-8 rounded-full shrink-0"
                        style={{ backgroundColor: ev.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">
                          {ev.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {ev.category}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
                      {new Date(ev.startTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        );

      case "tasks":
        return (
          <GlassCard key={key} hover>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-bold">Upcoming Tasks</h2>
              </div>
              <Link
                href="/dashboard/tasks"
                className="text-xs text-cyan-400 hover:underline inline-flex items-center gap-1"
              >
                All Tasks <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            {data.widgets.upcomingTasks.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                Zero pending tasks! Create a task or ask AI to plan your day.
              </p>
            ) : (
              <div className="space-y-2">
                {data.widgets.upcomingTasks.slice(0, 5).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--bg-secondary)]/70 border border-[var(--border-subtle)]"
                  >
                    <button
                      type="button"
                      onClick={() => quickToggleTask(task.id)}
                      aria-label={`Complete ${task.title}`}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                    >
                      <span className="w-4 h-4 rounded-md border border-[var(--border-strong)] group-hover:border-emerald-400 flex items-center justify-center shrink-0" />
                      <span className="text-xs font-medium truncate">
                        {task.title}
                      </span>
                    </button>
                    <Badge
                      tone={
                        task.priority === "CRITICAL"
                          ? "rose"
                          : task.priority === "HIGH"
                          ? "amber"
                          : "neutral"
                      }
                    >
                      {task.priority}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        );

      case "productivity":
        return (
          <GlassCard key={key} hover>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold">Weekly Productivity</h2>
              <span className="text-[11px] text-[var(--text-muted)]">
                Tasks completed vs scheduled
              </span>
            </div>
            <div className="h-52 w-full" aria-label="Weekly productivity chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.widgets.weeklyProductivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#111827",
                      border: "1px solid rgba(255,255,255,0.12)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="completed"
                    name="Completed"
                    fill="#6366F1"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="scheduled"
                    name="Scheduled"
                    fill="#06B6D4"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        );

      case "finance":
        return (
          <GlassCard key={key} hover>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold">Financial Overview</h2>
              <Link
                href="/dashboard/finance"
                className="text-xs text-cyan-400 hover:underline inline-flex items-center gap-1"
              >
                Finance OS <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="h-52 w-full" aria-label="Financial overview chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.widgets.financialOverview}>
                  <defs>
                    <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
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
                    fill="url(#incGrad)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#EF4444"
                    fill="url(#expGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        );

      case "transactions":
        return (
          <GlassCard key={key} hover>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold">Recent Transactions</h2>
              <Link
                href="/dashboard/finance"
                className="text-xs text-cyan-400 hover:underline"
              >
                Manage
              </Link>
            </div>
            {data.widgets.recentTransactions.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                No transactions logged yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data.widgets.recentTransactions.slice(0, 5).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[var(--border-subtle)] last:border-none"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{tx.description}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {tx.category} •{" "}
                        {new Date(tx.date).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`font-semibold tabular-nums shrink-0 ${
                        tx.type === "INCOME"
                          ? "text-emerald-400"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {tx.type === "INCOME" ? "+" : "-"}
                      {formatCurrency(tx.amount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        );

      case "habits":
        return (
          <GlassCard key={key} hover>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold">Habit Progress</h2>
              </div>
              <Link
                href="/dashboard/habits"
                className="text-xs text-cyan-400 hover:underline"
              >
                Check In
              </Link>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-3">
              {data.widgets.habitProgress.completedToday} of{" "}
              {data.widgets.habitProgress.totalHabits} habits checked off today
            </p>
            <div className="space-y-2">
              {data.widgets.habitProgress.habits.slice(0, 4).map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-secondary)]/70 border border-[var(--border-subtle)]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: h.color }}
                    />
                    <span className="text-xs font-medium truncate">
                      {h.title}
                    </span>
                  </div>
                  <Badge tone={h.completedToday ? "emerald" : "neutral"}>
                    {h.completedToday ? "Done" : `${h.currentStreak}d streak`}
                  </Badge>
                </div>
              ))}
            </div>
          </GlassCard>
        );

      case "health":
        return (
          <GlassCard key={key} hover>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-rose-400" />
                <h2 className="text-sm font-bold">Health Overview</h2>
              </div>
              <Link
                href="/dashboard/health"
                className="text-xs text-cyan-400 hover:underline"
              >
                Log Metrics
              </Link>
            </div>
            {latestHealth ? (
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-[var(--bg-secondary)]/70 border border-[var(--border-subtle)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Steps</p>
                  <p className="text-lg font-bold tabular-nums mt-1">
                    {latestHealth.steps.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-secondary)]/70 border border-[var(--border-subtle)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Sleep</p>
                  <p className="text-lg font-bold tabular-nums mt-1">
                    {latestHealth.sleepHours}h
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-secondary)]/70 border border-[var(--border-subtle)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Water</p>
                  <p className="text-lg font-bold tabular-nums mt-1">
                    {(latestHealth.waterMl / 1000).toFixed(1)}L
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                No manual health logs recorded yet.
              </p>
            )}
          </GlassCard>
        );

      case "ai_recommendations":
        return (
          <GlassCard key={key} hover>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-bold">AI Daily Recommendations</h2>
              </div>
              <Link
                href="/dashboard/assistant"
                className="text-xs text-indigo-400 hover:underline"
              >
                Open AI Chat
              </Link>
            </div>
            <div className="space-y-2.5">
              {data.widgets.aiRecommendations.map((rec) => (
                <Link
                  key={rec.title}
                  href={rec.href}
                  className="block p-3 rounded-xl bg-[var(--bg-secondary)]/70 border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">{rec.title}</p>
                    <Badge tone={rec.tone}>Insight</Badge>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">
                    {rec.detail}
                  </p>
                </Link>
              ))}
            </div>
          </GlassCard>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome & AI Briefing Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-3xl p-6 border border-[var(--border-strong)]"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              <span>{nowInfo.dateText}</span>
              {data.weather.configured && !data.weather.unavailable && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300">
                  <CloudSun className="w-3.5 h-3.5" />
                  {data.weather.city}: {data.weather.temperatureC}°C
                </span>
              )}
              {data.hasSampleData && (
                <Link href="/dashboard/settings">
                  <Badge tone="amber">Contains Sample Data</Badge>
                </Link>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1.5">
              {nowInfo.greeting}, {data.profile.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
              {nowInfo.quote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCustomizeOpen(true)}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Customize Widgets
            </Button>
            <Link href="/dashboard/assistant">
              <Button size="sm">
                <Sparkles className="w-3.5 h-3.5" />
                Ask SmartLife AI
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-2 text-[var(--text-secondary)]">
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <span>
              <strong>Daily Briefing:</strong> {data.aiSummary}
            </span>
          </div>
          {!data.weather.configured && (
            <Link
              href="/dashboard/settings"
              className="text-[11px] text-cyan-400 hover:underline shrink-0"
            >
              Configure weather city →
            </Link>
          )}
        </div>
      </motion.section>

      {/* 6 Animated KPI Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          {
            label: "Logged Balance",
            value: data.stats.totalBalance,
            formatter: (n: number) => formatCurrency(n, currency),
            icon: Wallet,
            color: "text-indigo-400",
          },
          {
            label: "Monthly Income",
            value: data.stats.monthlyIncome,
            formatter: (n: number) => formatCurrency(n, currency),
            icon: TrendingUp,
            color: "text-emerald-400",
          },
          {
            label: "Monthly Expenses",
            value: data.stats.monthlyExpenses,
            formatter: (n: number) => formatCurrency(n, currency),
            icon: TrendingDown,
            color: "text-rose-400",
          },
          {
            label: "Tasks Completed",
            value: data.stats.tasksCompleted,
            formatter: (n: number) =>
              `${Math.round(n)} / ${data.stats.totalTasks}`,
            icon: CheckCircle2,
            color: "text-cyan-400",
          },
          {
            label: "Active Goals",
            value: data.stats.activeGoals,
            icon: Target,
            color: "text-violet-400",
          },
          {
            label: "Best Active Streak",
            value: data.stats.currentHabitStreak,
            formatter: (n: number) => `${Math.round(n)} days`,
            icon: Flame,
            color: "text-amber-400",
          },
        ].map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <GlassCard hover className="p-4 h-full">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">
                    {stat.label}
                  </span>
                  <Icon className={`w-4 h-4 ${stat.color}`} />
                </div>
                <p className="text-xl font-bold mt-2">
                  <AnimatedCounter
                    value={stat.value}
                    formatter={stat.formatter}
                  />
                </p>
              </GlassCard>
            </motion.div>
          );
        })}
      </section>

      {/* Customizable 8-Widget Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {widgetOrder.map((key) => renderWidget(key))}
      </section>

      {/* Quick Actions Footer */}
      <section className="flex flex-wrap gap-2.5 pt-2">
        <Link href="/dashboard/tasks">
          <Button variant="outline" size="sm">
            <Plus className="w-3.5 h-3.5" /> New Task
          </Button>
        </Link>
        <Link href="/dashboard/finance">
          <Button variant="outline" size="sm">
            <Plus className="w-3.5 h-3.5" /> Log Transaction
          </Button>
        </Link>
        <Link href="/dashboard/goals">
          <Button variant="outline" size="sm">
            <Plus className="w-3.5 h-3.5" /> AI Goal Plan
          </Button>
        </Link>
      </section>

      {/* Widget Customization Modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Dashboard Widgets"
        description="Reorder or toggle visibility of your 8 overview widgets."
      >
        <div className="space-y-2">
          {Object.keys(WIDGET_LABELS).map((key) => {
            const index = widgetOrder.indexOf(key);
            const active = index !== -1;
            return (
              <div
                key={key}
                className="flex items-center justify-between p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/40"
              >
                <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleWidget(key)}
                    className="accent-indigo-500"
                  />
                  <span>{WIDGET_LABELS[key]}</span>
                </label>
                {active && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveWidget(index, -1)}
                      aria-label={`Move ${WIDGET_LABELS[key]} up`}
                      className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === widgetOrder.length - 1}
                      onClick={() => moveWidget(index, 1)}
                      aria-label={`Move ${WIDGET_LABELS[key]} down`}
                      className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setCustomizeOpen(false)}>
            Cancel
          </Button>
          <Button onClick={saveLayout}>Save Layout</Button>
        </div>
      </Modal>
    </div>
  );
}
