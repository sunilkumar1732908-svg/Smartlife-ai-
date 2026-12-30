"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Flame,
  Plus,
  Check,
  Trash2,
  Sparkles,
  Trophy,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/providers/toast-provider";
import { format, subDays } from "date-fns";

interface HabitLogItem {
  id: string;
  date: string;
  completed: boolean;
}

interface HabitItem {
  id: string;
  title: string;
  description?: string | null;
  category: string;
  color: string;
  frequency: string;
  targetPerWeek: number;
  reminderTime?: string | null;
  currentStreak: number;
  bestStreak: number;
  logs: HabitLogItem[];
}

export default function HabitsPage() {
  const { toast } = useToast();
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Wellness");
  const [color, setColor] = useState("#10B981");
  const [targetPerWeek, setTargetPerWeek] = useState("7");
  const [reminderTime, setReminderTime] = useState("08:00");

  const todayKey = format(new Date(), "yyyy-MM-dd");

  const loadHabits = async () => {
    try {
      const res = await fetch("/api/habits");
      if (res.ok) {
        const data = await res.json();
        setHabits(data.habits ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHabits();
  }, []);

  const toggleCheckIn = async (habitId: string, dateKey: string) => {
    const res = await fetch("/api/habits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_log", habitId, date: dateKey }),
    });
    if (res.ok) {
      loadHabits();
    }
  };

  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/habits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description: description || null,
        category,
        color,
        frequency: "daily",
        targetPerWeek: Number(targetPerWeek),
        reminderTime: reminderTime || null,
      }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Habit created" });
      setModalOpen(false);
      setTitle("");
      setDescription("");
      loadHabits();
    }
  };

  const deleteHabit = async (id: string) => {
    const res = await fetch(`/api/habits?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ type: "info", title: "Habit removed" });
      loadHabits();
    }
  };

  // 60-day GitHub-style contribution heatmap
  const heatmapDays = useMemo(() => {
    return Array.from({ length: 60 }).map((_, idx) => {
      const d = subDays(new Date(), 59 - idx);
      const key = format(d, "yyyy-MM-dd");
      const count = habits.reduce(
        (acc, h) => acc + (h.logs.some((l) => l.date === key) ? 1 : 0),
        0
      );
      return { date: key, count };
    });
  }, [habits]);

  // Weekly chart data
  const weeklyChart = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = subDays(new Date(), 6 - i);
      const key = format(d, "yyyy-MM-dd");
      const completed = habits.reduce(
        (acc, h) => acc + (h.logs.some((l) => l.date === key) ? 1 : 0),
        0
      );
      return { day: format(d, "EEE"), completed };
    });
  }, [habits]);

  const completedTodayCount = habits.filter((h) =>
    h.logs.some((l) => l.date === todayKey)
  ).length;
  const todayPct = habits.length
    ? Math.round((completedTodayCount / habits.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Habit Tracker</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Daily check-ins, streak momentum, and 60-day consistency heatmap.
          </p>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" />
          New Habit
        </Button>
      </div>

      {/* Overview Circular Progress & Weekly Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <GlassCard className="flex items-center gap-5">
          <div className="relative w-24 h-24 shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="rgba(148,163,184,0.18)"
                strokeWidth="10"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#10B981"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - todayPct / 100)}`}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-lg font-bold tabular-nums">
              {todayPct}%
            </span>
          </div>
          <div>
            <h2 className="text-base font-bold">Today&apos;s Completion</h2>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {completedTodayCount} of {habits.length} habits checked off today.
            </p>
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-amber-400">
              <Trophy className="w-3.5 h-3.5" />
              Best streak:{" "}
              {habits.reduce((m, h) => Math.max(m, h.bestStreak), 0)} days
            </div>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-2">
          <h2 className="text-sm font-bold mb-3">Weekly Habit Check-Ins</h2>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChart}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.12)"
                />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  allowDecimals={false}
                />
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
                  name="Check-ins"
                  fill="#10B981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* GitHub-Style Contribution Heatmap */}
      <GlassCard>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold">
            60-Day Habit Contribution Heatmap
          </h2>
          <span className="text-[11px] text-[var(--text-muted)]">
            Darker emerald = more habits completed
          </span>
        </div>
        <div className="grid grid-cols-15 sm:grid-cols-20 md:grid-cols-30 gap-1.5">
          {heatmapDays.map((cell) => {
            const intensity =
              cell.count === 0
                ? "bg-white/5"
                : cell.count === 1
                ? "bg-emerald-500/35"
                : cell.count === 2
                ? "bg-emerald-500/65"
                : "bg-emerald-400";
            return (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.count} habit check-in(s)`}
                className={`h-5 rounded ${intensity} border border-white/5`}
              />
            );
          })}
        </div>
      </GlassCard>

      {/* Habits List with 7-Day Interactive Matrix */}
      {loading ? (
        <div className="h-44 rounded-2xl bg-white/5 animate-pulse" />
      ) : habits.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="No habits tracked yet"
          description="Build consistency by creating a daily habit with reminders and streak tracking."
          action={<Button onClick={() => setModalOpen(true)}>Create Habit</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {habits.map((habit) => {
            const checkedToday = habit.logs.some((l) => l.date === todayKey);
            const last7 = Array.from({ length: 7 }).map((_, i) => {
              const d = subDays(new Date(), 6 - i);
              const k = format(d, "yyyy-MM-dd");
              return {
                key: k,
                label: format(d, "EEEEE"),
                done: habit.logs.some((l) => l.date === k),
              };
            });

            return (
              <GlassCard key={habit.id} hover className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: habit.color }}
                      />
                      <h3 className="text-sm font-bold">{habit.title}</h3>
                    </div>
                    {habit.description && (
                      <p className="text-xs text-[var(--text-muted)] mt-1">
                        {habit.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteHabit(habit.id)}
                    aria-label="Delete habit"
                    className="p-1.5 rounded-lg hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {last7.map((d) => (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => toggleCheckIn(habit.id, d.key)}
                        title={d.key}
                        className={`w-8 h-8 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          d.done
                            ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                            : "bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-muted)]"
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant={checkedToday ? "secondary" : "primary"}
                    onClick={() => toggleCheckIn(habit.id, todayKey)}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {checkedToday ? "Logged" : "Check In"}
                  </Button>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--border-subtle)]">
                  <Badge tone="emerald">
                    <Flame className="w-3 h-3" /> {habit.currentStreak}d current
                  </Badge>
                  <span className="text-[var(--text-muted)]">
                    Best: {habit.bestStreak}d • {habit.category}
                  </span>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* AI Habit Intelligence Tip */}
      {habits.length > 0 && (
        <GlassCard className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold">AI Habit Intelligence</p>
            <p className="text-[var(--text-muted)] mt-1">
              Habit stacking tip: anchor your lowest-streak habit immediately
              after a habit with a 5+ day streak to build automatic cue
              triggers.
            </p>
          </div>
        </GlassCard>
      )}

      {/* Create Habit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Daily Habit"
      >
        <form onSubmit={handleCreateHabit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">
              Habit Name
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 20-minute Morning Walk"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Description (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Weekly Goal
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={targetPerWeek}
                onChange={(e) => setTargetPerWeek(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Color</label>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              >
                <option value="#10B981">Emerald</option>
                <option value="#6366F1">Indigo</option>
                <option value="#06B6D4">Cyan</option>
                <option value="#F59E0B">Amber</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Reminder Time
            </label>
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Create Habit</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
