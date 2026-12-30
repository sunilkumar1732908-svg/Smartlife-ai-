"use client";

import React, { useEffect, useState } from "react";
import {
  Target,
  Plus,
  Sparkles,
  Check,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/providers/toast-provider";

interface MilestoneItem {
  id: string;
  title: string;
  targetAmount?: number | null;
  dueDate?: string | null;
  completed: boolean;
}

interface GoalItem {
  id: string;
  title: string;
  description?: string | null;
  category:
    | "FINANCIAL"
    | "CAREER"
    | "FITNESS"
    | "EDUCATION"
    | "PERSONAL_DEVELOPMENT"
    | "LIFESTYLE";
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline?: string | null;
  status: "ACTIVE" | "COMPLETED" | "PAUSED";
  milestones: MilestoneItem[];
}

interface AiDraft {
  title: string;
  description: string;
  category: GoalItem["category"];
  targetValue: number;
  unit: string;
  deadline: string;
  monthlyTarget: number;
  weeklyTarget: number;
  actionSteps: string[];
  milestones: Array<{
    title: string;
    targetAmount?: number;
    dueDate?: string;
  }>;
}

export default function GoalsPage() {
  const { toast } = useToast();
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"ACTIVE" | "COMPLETED">("ACTIVE");

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiDraft, setAiDraft] = useState<AiDraft | null>(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<GoalItem["category"]>("FINANCIAL");
  const [targetValue, setTargetValue] = useState("10000");
  const [currentValue, setCurrentValue] = useState("0");
  const [unit, setUnit] = useState("USD");
  const [deadline, setDeadline] = useState("");

  const loadGoals = async () => {
    try {
      const res = await fetch("/api/goals");
      if (res.ok) {
        const data = await res.json();
        setGoals(data.goals ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGoals();
  }, []);

  const generateAiPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setGeneratingPlan(true);
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ai_plan", prompt: aiPrompt }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiDraft(data.draft);
      }
    } finally {
      setGeneratingPlan(false);
    }
  };

  const approveAndSaveAiDraft = async () => {
    if (!aiDraft) return;
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: aiDraft.title,
        description: aiDraft.description,
        category: aiDraft.category,
        targetValue: Number(aiDraft.targetValue),
        currentValue: 0,
        unit: aiDraft.unit,
        deadline: aiDraft.deadline
          ? new Date(aiDraft.deadline).toISOString()
          : null,
        milestones: aiDraft.milestones,
        aiGeneratedPlan: {
          monthlyTarget: aiDraft.monthlyTarget,
          weeklyTarget: aiDraft.weeklyTarget,
          actionSteps: aiDraft.actionSteps,
        },
      }),
    });
    if (res.ok) {
      toast({
        type: "success",
        title: "AI Goal Plan saved with milestones",
      });
      setAiDraft(null);
      setAiPrompt("");
      loadGoals();
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        category,
        targetValue: Number(targetValue),
        currentValue: Number(currentValue),
        unit,
        deadline: deadline ? new Date(deadline).toISOString() : null,
      }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Goal created" });
      setCreateOpen(false);
      setTitle("");
      loadGoals();
    }
  };

  const updateProgress = async (goal: GoalItem, delta: number) => {
    const next = Math.max(0, goal.currentValue + delta);
    const res = await fetch("/api/goals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: goal.id, currentValue: next }),
    });
    if (res.ok) loadGoals();
  };

  const toggleMilestone = async (milestoneId: string) => {
    const res = await fetch("/api/goals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toggleMilestoneId: milestoneId }),
    });
    if (res.ok) loadGoals();
  };

  const deleteGoal = async (id: string) => {
    const res = await fetch(`/api/goals?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ type: "info", title: "Goal deleted" });
      loadGoals();
    }
  };

  const visibleGoals = goals.filter((g) =>
    tab === "COMPLETED" ? g.status === "COMPLETED" : g.status !== "COMPLETED"
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Goals & Personal Planning
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Turn bold ambitions into editable AI roadmaps and measurable
            milestones.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          New Goal
        </Button>
      </div>

      {/* AI Goal Planner */}
      <GlassCard className="border border-[var(--border-strong)]">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-bold">AI Goal Planner</h2>
        </div>
        <form
          onSubmit={generateAiPlan}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder='Try: "I want to save ₹1,00,000 in 12 months" or "Run 100 km in 3 months"'
            className="flex-1 h-10 px-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm"
          />
          <Button type="submit" loading={generatingPlan}>
            Generate Editable Plan
          </Button>
        </form>

        {aiDraft && (
          <div className="mt-5 p-4 rounded-2xl bg-[var(--bg-secondary)] border border-indigo-500/35 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-indigo-400">
                Review & Edit AI-Generated Goal Plan
              </span>
              <button
                type="button"
                onClick={() => setAiDraft(null)}
                className="text-xs text-[var(--text-muted)]"
              >
                Discard
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                  Goal Title
                </label>
                <input
                  type="text"
                  value={aiDraft.title}
                  onChange={(e) =>
                    setAiDraft({ ...aiDraft, title: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                  Target ({aiDraft.unit})
                </label>
                <input
                  type="number"
                  value={aiDraft.targetValue}
                  onChange={(e) =>
                    setAiDraft({
                      ...aiDraft,
                      targetValue: Number(e.target.value),
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--bg-primary)]/50 border border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">
                  Monthly Target Pace:
                </span>{" "}
                <strong className="text-emerald-400 tabular-nums">
                  {aiDraft.monthlyTarget.toLocaleString()} {aiDraft.unit}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-primary)]/50 border border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">
                  Weekly Milestone Pace:
                </span>{" "}
                <strong className="text-cyan-400 tabular-nums">
                  {aiDraft.weeklyTarget.toLocaleString()} {aiDraft.unit}
                </strong>
              </div>
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                Proposed Milestones
              </p>
              {aiDraft.milestones.map((m, idx) => (
                <div
                  key={idx}
                  className="text-xs px-3 py-2 rounded-lg bg-[var(--bg-primary)]/50 border border-[var(--border-subtle)] flex justify-between"
                >
                  <span>{m.title}</span>
                  <span className="font-mono text-[var(--text-muted)]">
                    {m.dueDate}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={approveAndSaveAiDraft}>
                <CheckCircle2 className="w-4 h-4" />
                Approve & Save Goal
              </Button>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Active / Completed Switch */}
      <div className="flex gap-2">
        {(["ACTIVE", "COMPLETED"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
              tab === t
                ? "bg-indigo-500 text-white"
                : "bg-[var(--glass-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)]"
            }`}
          >
            {t === "ACTIVE" ? "Active Goals" : "Completed Goals"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-44 rounded-2xl bg-white/5 animate-pulse" />
      ) : visibleGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          title={`No ${tab.toLowerCase()} goals`}
          description="Use the AI Goal Planner above or create a measurable goal manually."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleGoals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round(
                (goal.currentValue / Math.max(1, goal.targetValue)) * 100
              )
            );
            const stepAmount = Math.max(
              1,
              Math.round(goal.targetValue * 0.1)
            );
            return (
              <GlassCard key={goal.id} hover className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge tone="indigo">{goal.category}</Badge>
                    <h3 className="text-base font-bold mt-2">{goal.title}</h3>
                    {goal.description && (
                      <p className="text-xs text-[var(--text-muted)] mt-1">
                        {goal.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteGoal(goal.id)}
                    aria-label="Delete goal"
                    className="p-1.5 rounded-lg hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="tabular-nums font-semibold">
                      {goal.currentValue.toLocaleString()} /{" "}
                      {goal.targetValue.toLocaleString()} {goal.unit}
                    </span>
                    <span className="text-cyan-400 font-bold tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {goal.milestones.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {goal.milestones.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        onClick={() => toggleMilestone(ms.id)}
                        className="w-full flex items-center gap-2 text-xs text-left cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            ms.completed
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "border-[var(--border-strong)]"
                          }`}
                        >
                          {ms.completed && <Check className="w-3 h-3" />}
                        </span>
                        <span
                          className={
                            ms.completed
                              ? "line-through text-[var(--text-muted)]"
                              : ""
                          }
                        >
                          {ms.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs">
                  <span className="text-[var(--text-muted)]">
                    {goal.deadline
                      ? `Target: ${new Date(goal.deadline).toLocaleDateString()}`
                      : "No deadline"}
                  </span>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateProgress(goal, stepAmount)}
                    >
                      +{stepAmount.toLocaleString()} {goal.unit}
                    </Button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Create Goal Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Personal Goal"
      >
        <form onSubmit={handleCreateGoal} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Build Emergency Fund"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as GoalItem["category"])
                }
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              >
                <option value="FINANCIAL">Financial</option>
                <option value="CAREER">Career</option>
                <option value="FITNESS">Fitness</option>
                <option value="EDUCATION">Education</option>
                <option value="PERSONAL_DEVELOPMENT">Personal Dev</option>
                <option value="LIFESTYLE">Lifestyle</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Current</label>
              <input
                type="number"
                min={0}
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Target</label>
              <input
                type="number"
                required
                min={1}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Create Goal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
