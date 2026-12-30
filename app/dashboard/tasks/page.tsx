"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  CheckSquare,
  Kanban,
  Calendar as CalendarIcon,
  List,
  Trash2,
  Edit3,
  Sparkles,
  Check,
  Repeat,
  Clock,
} from "lucide-react";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/providers/toast-provider";
import { isToday, isPast, isFuture, startOfDay } from "date-fns";

interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

interface TaskItem {
  id: string;
  title: string;
  description?: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  category: string;
  dueDate?: string | null;
  recurringRule?: string | null;
  estimatedMinutes?: number | null;
  subtasks: Subtask[];
}

const PRIORITY_TONE: Record<
  TaskItem["priority"],
  "rose" | "amber" | "indigo" | "neutral"
> = {
  CRITICAL: "rose",
  HIGH: "amber",
  MEDIUM: "indigo",
  LOW: "neutral",
};

const COLUMNS: Array<{ id: TaskItem["status"]; label: string }> = [
  { id: "TODO", label: "To Do" },
  { id: "IN_PROGRESS", label: "In Progress" },
  { id: "DONE", label: "Completed" },
];

export default function TasksPage() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewFilter, setViewFilter] = useState<
    "all" | "today" | "upcoming" | "completed" | "overdue"
  >("all");
  const [layoutMode, setLayoutMode] = useState<"list" | "kanban" | "calendar">(
    "list"
  );
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskItem["priority"]>("MEDIUM");
  const [category, setCategory] = useState("Work");
  const [dueDate, setDueDate] = useState("");
  const [recurringRule, setRecurringRule] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("45");
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [subtasksInput, setSubtasksInput] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const loadTasks = async () => {
    try {
      const res = await fetch("/api/tasks");
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle("");
    setDescription("");
    setPriority("MEDIUM");
    setCategory("Work");
    setDueDate("");
    setRecurringRule("");
    setEstimatedMinutes("45");
    setSubtasksInput([]);
    setModalOpen(true);
  };

  const openEditModal = (task: TaskItem) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description ?? "");
    setPriority(task.priority);
    setCategory(task.category);
    setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : "");
    setRecurringRule(task.recurringRule ?? "");
    setEstimatedMinutes(
      task.estimatedMinutes ? String(task.estimatedMinutes) : "45"
    );
    setSubtasksInput([]);
    setModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        description: description || null,
        priority,
        category,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        recurringRule: recurringRule || null,
        estimatedMinutes: estimatedMinutes ? Number(estimatedMinutes) : null,
        ...(editingTask ? {} : { subtasks: subtasksInput }),
      };

      const res = await fetch(
        editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks",
        {
          method: editingTask ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        const data = await res.json();
        toast({ type: "error", title: data.error ?? "Failed to save task" });
        return;
      }

      toast({
        type: "success",
        title: editingTask ? "Task updated" : "Task created",
      });
      setModalOpen(false);
      loadTasks();
    } finally {
      setSaving(false);
    }
  };

  const updateTaskStatus = async (
    taskId: string,
    status: TaskItem["status"]
  ) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status } : t))
    );
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadTasks();
  };

  const toggleSubtask = async (taskId: string, subtaskId: string) => {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toggleSubtaskId: subtaskId }),
    });
    if (res.ok) loadTasks();
  };

  const deleteTask = async (taskId: string) => {
    const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    if (res.ok) {
      toast({ type: "info", title: "Task deleted" });
      loadTasks();
    }
  };

  const generateAiSuggestedTask = async () => {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "15-Minute Evening Priority Reset & Inbox Zero",
        description:
          "AI-suggested routine to review tomorrow's top 3 priorities before shutdown.",
        priority: "MEDIUM",
        category: "Productivity",
        dueDate: new Date().toISOString(),
        estimatedMinutes: 15,
      }),
    });
    if (res.ok) {
      toast({
        type: "success",
        title: "Added AI-recommended routine task",
      });
      loadTasks();
    }
  };

  const filteredTasks = useMemo(() => {
    const todayStart = startOfDay(new Date());
    return tasks.filter((t) => {
      if (
        search &&
        !t.title.toLowerCase().includes(search.toLowerCase()) &&
        !t.category.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter) {
        return false;
      }
      const d = t.dueDate ? new Date(t.dueDate) : null;
      if (viewFilter === "today") return d ? isToday(d) && t.status !== "DONE" : false;
      if (viewFilter === "upcoming")
        return d ? isFuture(d) && t.status !== "DONE" : false;
      if (viewFilter === "completed") return t.status === "DONE";
      if (viewFilter === "overdue")
        return d ? isPast(d) && d < todayStart && t.status !== "DONE" : false;
      return true;
    });
  }, [tasks, search, priorityFilter, viewFilter]);

  const completedCount = tasks.filter((t) => t.status === "DONE").length;
  const completionRate = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Smart Task Manager</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {completedCount} of {tasks.length} tasks completed ({completionRate}%
            progress)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={generateAiSuggestedTask}>
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            AI Suggest Task
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="w-4 h-4" />
            New Task
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <GlassCard className="p-4">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-medium">Overall Completion Velocity</span>
          <span className="tabular-nums font-semibold text-indigo-400">
            {completionRate}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </GlassCard>

      {/* Filters & View Mode Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All Tasks" },
            { id: "today", label: "Today" },
            { id: "upcoming", label: "Upcoming" },
            { id: "overdue", label: "Overdue" },
            { id: "completed", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setViewFilter(tab.id as typeof viewFilter)
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                viewFilter === tab.id
                  ? "bg-indigo-500 text-white"
                  : "bg-[var(--glass-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="h-9 pl-8 pr-3 rounded-xl bg-[var(--glass-surface)] border border-[var(--border-subtle)] text-xs w-44 sm:w-52"
            />
          </div>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 px-3 rounded-xl bg-[var(--glass-surface)] border border-[var(--border-subtle)] text-xs"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)] p-0.5">
            {[
              { id: "list", icon: List, label: "List" },
              { id: "kanban", icon: Kanban, label: "Kanban" },
              { id: "calendar", icon: CalendarIcon, label: "Calendar" },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setLayoutMode(m.id as typeof layoutMode)}
                  aria-label={`${m.label} view`}
                  className={`px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer ${
                    layoutMode === m.id
                      ? "bg-indigo-500 text-white"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="h-48 rounded-2xl bg-white/5 animate-pulse" />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks match this view"
          description="Create a task with deadlines, priorities, and subtasks to keep your execution sharp."
          action={<Button onClick={openCreateModal}>Create Task</Button>}
        />
      ) : layoutMode === "list" ? (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <GlassCard key={task.id} hover className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      updateTaskStatus(
                        task.id,
                        task.status === "DONE" ? "TODO" : "DONE"
                      )
                    }
                    aria-label={`Toggle completion for ${task.title}`}
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition ${
                      task.status === "DONE"
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "border-[var(--border-strong)] hover:border-indigo-400"
                    }`}
                  >
                    {task.status === "DONE" && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-semibold ${
                          task.status === "DONE"
                            ? "line-through text-[var(--text-muted)]"
                            : ""
                        }`}
                      >
                        {task.title}
                      </h3>
                      <Badge tone={PRIORITY_TONE[task.priority]}>
                        {task.priority}
                      </Badge>
                      <Badge tone="neutral">{task.category}</Badge>
                      {task.recurringRule && (
                        <Badge tone="cyan">
                          <Repeat className="w-3 h-3" />
                          {task.recurringRule}
                        </Badge>
                      )}
                    </div>
                    {task.description && (
                      <p className="text-xs text-[var(--text-muted)] mt-1">
                        {task.description}
                      </p>
                    )}
                    {task.subtasks.length > 0 && (
                      <div className="mt-3 space-y-1.5 pl-1 border-l border-[var(--border-subtle)]">
                        {task.subtasks.map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => toggleSubtask(task.id, sub.id)}
                            className="flex items-center gap-2 text-xs text-left cursor-pointer hover:text-[var(--text-primary)]"
                          >
                            <span
                              className={`w-3.5 h-3.5 rounded border flex items-center justify-center ${
                                sub.completed
                                  ? "bg-indigo-500 border-indigo-500 text-white"
                                  : "border-[var(--border-strong)]"
                              }`}
                            >
                              {sub.completed && <Check className="w-2.5 h-2.5" />}
                            </span>
                            <span
                              className={
                                sub.completed
                                  ? "line-through text-[var(--text-muted)]"
                                  : ""
                              }
                            >
                              {sub.title}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                  {task.estimatedMinutes && (
                    <span className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {task.estimatedMinutes}m
                    </span>
                  )}
                  {task.dueDate && (
                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                      {new Date(task.dueDate).toLocaleDateString()}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(task)}
                    aria-label="Edit task"
                    className="p-1.5 rounded-lg hover:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    aria-label="Delete task"
                    className="p-1.5 rounded-lg hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      ) : layoutMode === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            return (
              <div
                key={col.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedTaskId) {
                    updateTaskStatus(draggedTaskId, col.id);
                    setDraggedTaskId(null);
                  }
                }}
                className="glass-card rounded-2xl p-4 min-h-[340px] flex flex-col gap-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                  <span className="text-sm font-bold">{col.label}</span>
                  <Badge tone="indigo">{colTasks.length}</Badge>
                </div>
                {colTasks.map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => setDraggedTaskId(task.id)}
                    className="p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] cursor-grab active:cursor-grabbing space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold">{task.title}</p>
                      <Badge tone={PRIORITY_TONE[task.priority]}>
                        {task.priority}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span>{task.category}</span>
                      <div className="flex gap-1">
                        {COLUMNS.filter((c) => c.id !== col.id).map((target) => (
                          <button
                            key={target.id}
                            type="button"
                            onClick={() => updateTaskStatus(task.id, target.id)}
                            className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-indigo-500/20 text-[10px]"
                          >
                            → {target.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTasks.map((task) => (
            <GlassCard key={task.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-cyan-400">
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString()
                    : "Unscheduled"}
                </span>
                <Badge tone={PRIORITY_TONE[task.priority]}>
                  {task.priority}
                </Badge>
              </div>
              <h3 className="text-sm font-bold">{task.title}</h3>
              <p className="text-xs text-[var(--text-muted)]">
                {task.category} • {task.status}
              </p>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Create / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? "Edit Task" : "Create New Task"}
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Task Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Audit monthly subscriptions"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes or checklist context"
              className="w-full p-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as TaskItem["priority"])
                }
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Recurring
              </label>
              <select
                value={recurringRule}
                onChange={(e) => setRecurringRule(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              >
                <option value="">None</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Est. Mins
              </label>
              <input
                type="number"
                min={5}
                max={480}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
          </div>

          {!editingTask && (
            <div>
              <label className="block text-xs font-medium mb-1">
                Subtasks (optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={subtaskDraft}
                  onChange={(e) => setSubtaskDraft(e.target.value)}
                  placeholder="Add a subtask step..."
                  className="flex-1 h-9 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (subtaskDraft.trim()) {
                      setSubtasksInput((prev) => [
                        ...prev,
                        subtaskDraft.trim(),
                      ]);
                      setSubtaskDraft("");
                    }
                  }}
                >
                  Add
                </Button>
              </div>
              {subtasksInput.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-[var(--text-muted)]">
                  {subtasksInput.map((s, idx) => (
                    <li key={idx}>• {s}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingTask ? "Save Changes" : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
