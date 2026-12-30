"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart3,
  Sparkles,
  CheckCircle2,
  Wallet,
  HeartPulse,
  Target,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import { GlassCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/format";

interface AnalyticsData {
  summary: {
    taskCompletionRate: number;
    completedTasks: number;
    totalTasks: number;
    thisMonthIncome: number;
    thisMonthSpend: number;
    lastMonthSpend: number;
    savingsRate: number;
    activeGoals: number;
    completedGoals: number;
    totalWorkouts: number;
    habitConsistency30d: number;
  };
  insights: Array<{
    category: string;
    message: string;
    metric: string;
  }>;
  charts: {
    last7Days: Array<{
      day: string;
      habitCheckins: number;
      sleepHours: number;
      steps: number;
    }>;
    categorySpend: Array<{ name: string; value: number }>;
  };
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetch("/api/analytics"), fetch("/api/auth/me")])
      .then(async ([aRes, mRes]) => {
        if (aRes.ok) setData(await aRes.json());
        if (mRes.ok) {
          const me = await mRes.json();
          setCurrency(me.preferences?.currency ?? "USD");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="h-72 rounded-2xl bg-white/5 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Analytics & Personal Insights
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          All metrics and AI insights below are computed strictly from your
          stored SmartLife records.
        </p>
      </div>

      {/* Top Cross-Domain Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Task Completion Rate</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">
            {data.summary.taskCompletionRate}%
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            {data.summary.completedTasks} of {data.summary.totalTasks} tasks done
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Monthly Savings Rate</span>
            <Wallet className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2 text-emerald-400">
            {data.summary.savingsRate}%
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            Spend: {formatCurrency(data.summary.thisMonthSpend, currency)}
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>30-Day Habit Consistency</span>
            <HeartPulse className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2 text-cyan-400">
            {data.summary.habitConsistency30d}%
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            {data.summary.totalWorkouts} workouts logged
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Goal Execution</span>
            <Target className="w-4 h-4 text-violet-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">
            {data.summary.activeGoals} active
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            {data.summary.completedGoals} goals completed
          </p>
        </GlassCard>
      </div>

      {/* SmartLife AI Insights */}
      <GlassCard>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-bold">
            SmartLife AI Data-Backed Insights
          </h2>
        </div>
        {data.insights.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4">
            Log tasks, expenses, habits, or sleep metrics to unlock verified
            personal insights.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.insights.map((ins, i) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-start justify-between gap-3"
              >
                <div>
                  <Badge tone="cyan">{ins.category}</Badge>
                  <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                    {ins.message}
                  </p>
                </div>
                <span className="text-sm font-bold font-mono text-indigo-400 shrink-0">
                  {ins.metric}
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Accessible Charts with Textual Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold">
              7-Day Sleep & Habit Consistency
            </h2>
            <BarChart3 className="w-4 h-4 text-[var(--text-muted)]" />
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.charts.last7Days}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.12)"
                />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111827",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="sleepHours"
                  name="Sleep (hrs)"
                  stroke="#06B6D4"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="habitCheckins"
                  name="Habits Done"
                  stroke="#10B981"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] mt-2">
            Summary: Tracks daily logged sleep hours alongside daily habit
            check-ins over the past 7 days.
          </p>
        </GlassCard>

        <GlassCard>
          <h2 className="text-sm font-bold mb-3">
            This Month Spending by Category
          </h2>
          {data.charts.categorySpend.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-16 text-center">
              No monthly expense categories recorded yet.
            </p>
          ) : (
            <>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.categorySpend}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(148,163,184,0.12)"
                    />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#111827",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="value"
                      name="Amount"
                      fill="#6366F1"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-2">
                Summary: Total monthly logged expenses equal{" "}
                {formatCurrency(data.summary.thisMonthSpend, currency)} compared
                to {formatCurrency(data.summary.lastMonthSpend, currency)} last
                month.
              </p>
            </>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
