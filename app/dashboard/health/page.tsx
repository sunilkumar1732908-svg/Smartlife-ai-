"use client";

import React, { useEffect, useState } from "react";
import {
  HeartPulse,
  Footprints,
  Droplets,
  Moon,
  Flame,
  Dumbbell,
  Plus,
  Trash2,
  Sparkles,
  Info,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/providers/toast-provider";

interface HealthRecordItem {
  id: string;
  date: string;
  steps: number;
  waterMl: number;
  sleepHours: number;
  weightKg?: number | null;
  caloriesIn: number;
  caloriesOut: number;
  source: "MANUAL" | "DEVICE";
}

interface WorkoutItem {
  id: string;
  title: string;
  category: string;
  durationMinutes: number;
  caloriesBurned: number;
  exercises: Array<{
    name: string;
    sets?: number;
    reps?: string;
    duration?: string;
  }>;
  date: string;
  source: "MANUAL" | "DEVICE";
}

const EXERCISE_LIBRARY = [
  { name: "Barbell Back Squat", category: "Strength", target: "Quads & Core" },
  { name: "Incline Dumbbell Press", category: "Strength", target: "Upper Chest" },
  { name: "Zone 2 Aerobic Run", category: "Cardio", target: "Endurance" },
  { name: "Kettlebell Swings", category: "HIIT", target: "Posterior Chain" },
  { name: "Thoracic & Hip Mobility", category: "Recovery", target: "Joints" },
];

export default function HealthPage() {
  const { toast } = useToast();
  const [records, setRecords] = useState<HealthRecordItem[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [steps, setSteps] = useState("8500");
  const [waterMl, setWaterMl] = useState("2500");
  const [sleepHours, setSleepHours] = useState("7.5");
  const [weightKg, setWeightKg] = useState("72.0");
  const [caloriesIn, setCaloriesIn] = useState("2100");
  const [caloriesOut, setCaloriesOut] = useState("2450");

  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [wTitle, setWTitle] = useState("");
  const [wCategory, setWCategory] = useState("Strength");
  const [wDuration, setWDuration] = useState("45");
  const [wCalories, setWCalories] = useState("350");

  const [aiPlanOpen, setAiPlanOpen] = useState(false);
  const [fitnessGoal, setFitnessGoal] = useState("Balanced Strength & Cardio");

  const loadHealth = async () => {
    try {
      const res = await fetch("/api/health");
      if (res.ok) {
        const data = await res.json();
        setRecords(data.records ?? []);
        setWorkouts(data.workouts ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHealth();
  }, []);

  const handleSaveMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/health", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        steps: Number(steps),
        waterMl: Number(waterMl),
        sleepHours: Number(sleepHours),
        weightKg: weightKg ? Number(weightKg) : null,
        caloriesIn: Number(caloriesIn),
        caloriesOut: Number(caloriesOut),
        source: "MANUAL",
      }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Daily health metrics logged" });
      setLogModalOpen(false);
      loadHealth();
    }
  };

  const handleSaveWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/health", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "workout",
        title: wTitle,
        category: wCategory,
        durationMinutes: Number(wDuration),
        caloriesBurned: Number(wCalories),
        exercises: [{ name: wTitle, duration: `${wDuration} min` }],
        source: "MANUAL",
      }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Workout session recorded" });
      setWorkoutModalOpen(false);
      setWTitle("");
      loadHealth();
    }
  };

  const deleteWorkout = async (id: string) => {
    const res = await fetch(`/api/health?workoutId=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ type: "info", title: "Workout deleted" });
      loadHealth();
    }
  };

  const latest = records[records.length - 1];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Health & Fitness Tracker
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Track manual check-ins, workouts, sleep, hydration, and weight
            trends.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAiPlanOpen(true)}
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            AI Workout Plan
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWorkoutModalOpen(true)}
          >
            <Dumbbell className="w-3.5 h-3.5" />
            Log Workout
          </Button>
          <Button size="sm" onClick={() => setLogModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Log Daily Metrics
          </Button>
        </div>
      </div>

      {/* Non-diagnostic & source transparency notice */}
      <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/5 p-3.5 flex items-start gap-2.5 text-xs text-[var(--text-secondary)]">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <span>
          Entries logged below are marked by source (<strong>MANUAL</strong>{" "}
          self-entry vs connected <strong>DEVICE</strong> sync). SmartLife AI
          provides general wellness analytics and does not diagnose medical
          conditions.
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Latest Steps</span>
            <Footprints className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">
            {latest ? latest.steps.toLocaleString() : "0"}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            Source: {latest?.source ?? "MANUAL"}
          </p>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Water Intake</span>
            <Droplets className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">
            {latest ? `${(latest.waterMl / 1000).toFixed(1)} L` : "0.0 L"}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            Target: 2.5 L / day
          </p>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Sleep Duration</span>
            <Moon className="w-4 h-4 text-violet-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">
            {latest ? `${latest.sleepHours} hrs` : "0 hrs"}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            Target: 7.5 – 8.5 hrs
          </p>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Net Energy</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">
            {latest ? `${latest.caloriesOut} kcal` : "0 kcal"}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            Intake: {latest?.caloriesIn ?? 0} kcal
          </p>
        </GlassCard>
      </div>

      {/* Charts */}
      {!loading && records.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <GlassCard>
            <h2 className="text-sm font-bold mb-4">Daily Steps Trend</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={records}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.12)"
                  />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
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
                    dataKey="steps"
                    name="Steps"
                    fill="#6366F1"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <GlassCard>
            <h2 className="text-sm font-bold mb-4">Sleep & Weight Progress</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={records}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.12)"
                  />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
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
                    dataKey="sleepHours"
                    name="Sleep (hrs)"
                    stroke="#06B6D4"
                    fill="#06B6D4"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Workouts & Exercise Library */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <GlassCard className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold">Workout History</h2>
            <span className="text-xs text-[var(--text-muted)]">
              {workouts.length} sessions logged
            </span>
          </div>
          {workouts.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">
              No workouts logged yet. Click &ldquo;Log Workout&rdquo; to record
              your training.
            </p>
          ) : (
            <div className="space-y-2.5">
              {workouts.map((w) => (
                <div
                  key={w.id}
                  className="p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold">{w.title}</p>
                      <Badge tone="indigo">{w.category}</Badge>
                      <Badge tone="neutral">{w.source}</Badge>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-1">
                      {w.durationMinutes} min • {w.caloriesBurned} kcal •{" "}
                      {new Date(w.date).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteWorkout(w.id)}
                    aria-label="Delete workout"
                    className="p-1.5 rounded-lg hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <div className="flex items-center gap-2 mb-4">
            <HeartPulse className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold">Exercise Library</h2>
          </div>
          <div className="space-y-2">
            {EXERCISE_LIBRARY.map((ex) => (
              <button
                key={ex.name}
                type="button"
                onClick={() => {
                  setWTitle(ex.name);
                  setWCategory(ex.category);
                  setWorkoutModalOpen(true);
                }}
                className="w-full text-left p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition cursor-pointer"
              >
                <p className="text-xs font-semibold">{ex.name}</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {ex.category} • Focus: {ex.target}
                </p>
              </button>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Log Daily Metrics Modal */}
      <Modal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        title="Log Daily Health Metrics (Manual Entry)"
      >
        <form onSubmit={handleSaveMetrics} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Steps</label>
              <input
                type="number"
                min={0}
                value={steps}
                onChange={(e) => setSteps(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Water (ml)
              </label>
              <input
                type="number"
                min={0}
                value={waterMl}
                onChange={(e) => setWaterMl(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Sleep (hrs)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={24}
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Calories In
              </label>
              <input
                type="number"
                value={caloriesIn}
                onChange={(e) => setCaloriesIn(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Calories Burned
              </label>
              <input
                type="number"
                value={caloriesOut}
                onChange={(e) => setCaloriesOut(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setLogModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save Metrics</Button>
          </div>
        </form>
      </Modal>

      {/* Log Workout Modal */}
      <Modal
        open={workoutModalOpen}
        onClose={() => setWorkoutModalOpen(false)}
        title="Log Workout Session"
      >
        <form onSubmit={handleSaveWorkout} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">
              Workout Title
            </label>
            <input
              type="text"
              required
              value={wTitle}
              onChange={(e) => setWTitle(e.target.value)}
              placeholder="e.g., Full Body Strength"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={wCategory}
                onChange={(e) => setWCategory(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              >
                <option value="Strength">Strength</option>
                <option value="Cardio">Cardio</option>
                <option value="HIIT">HIIT</option>
                <option value="Mobility">Mobility</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Duration (min)
              </label>
              <input
                type="number"
                required
                min={1}
                value={wDuration}
                onChange={(e) => setWDuration(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Est. kcal
              </label>
              <input
                type="number"
                min={0}
                value={wCalories}
                onChange={(e) => setWCalories(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setWorkoutModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save Workout</Button>
          </div>
        </form>
      </Modal>

      {/* AI Workout Plan Modal */}
      <Modal
        open={aiPlanOpen}
        onClose={() => setAiPlanOpen(false)}
        title="AI Weekly Workout Planner"
        description="Suggested general wellness routine tailored to your focus. Adjust weights and intensity to match your ability."
      >
        <div className="space-y-4">
          <select
            value={fitnessGoal}
            onChange={(e) => setFitnessGoal(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
          >
            <option value="Balanced Strength & Cardio">
              Balanced Strength & Cardio (4 days/wk)
            </option>
            <option value="Endurance & Fat Loss">
              Endurance & Zone 2 Conditioning (5 days/wk)
            </option>
            <option value="Desk Worker Mobility & Core">
              Mobility, Posture & Core (4 days/wk)
            </option>
          </select>

          <div className="space-y-2 text-xs">
            {[
              { day: "Monday", plan: "Upper Body Strength (45m) + 8,000 steps" },
              { day: "Wednesday", plan: "Zone 2 Cardio Run/Cycle (40m)" },
              { day: "Friday", plan: "Lower Body & Core Stability (45m)" },
              { day: "Sunday", plan: "Active Recovery & Mobility Flow (25m)" },
            ].map((item) => (
              <div
                key={item.day}
                className="p-3 rounded-xl bg-[var(--bg-primary)]/50 border border-[var(--border-subtle)] flex justify-between"
              >
                <span className="font-bold text-indigo-400">{item.day}</span>
                <span>{item.plan}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Button onClick={() => setAiPlanOpen(false)}>Close Plan</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
