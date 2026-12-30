"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Plus,
  Sparkles,
  AlertTriangle,
  Clock,
  MapPin,
  Trash2,
  Edit3,
  ChevronLeft,
  ChevronRight,
  Repeat,
} from "lucide-react";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/providers/toast-provider";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from "date-fns";

interface CalendarEventItem {
  id: string;
  title: string;
  description?: string | null;
  startTime: string;
  endTime: string;
  allDay: boolean;
  category: string;
  location?: string | null;
  reminderMinutes?: number | null;
  recurringRule?: string | null;
  color: string;
  isTimeBlock: boolean;
}

interface SuggestedBlock {
  title: string;
  startTime: string;
  endTime: string;
  category: string;
  color: string;
  linkedTaskId: string;
  isTimeBlock: boolean;
}

export default function SmartCalendarPage() {
  const { toast } = useToast();
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [conflicts, setConflicts] = useState<
    Array<{ eventA: string; eventB: string; startTime: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [cursorDate, setCursorDate] = useState(new Date());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEventItem | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [category, setCategory] = useState("Work");
  const [location, setLocation] = useState("");
  const [color, setColor] = useState("#6366F1");
  const [isTimeBlock, setIsTimeBlock] = useState(false);
  const [recurringRule, setRecurringRule] = useState("");
  const [reminderMinutes, setReminderMinutes] = useState("15");
  const [saving, setSaving] = useState(false);

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestedBlock[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const loadEvents = async () => {
    try {
      const res = await fetch("/api/calendar");
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events ?? []);
        setConflicts(data.conflicts ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const openCreate = (day?: Date) => {
    const base = day ?? cursorDate;
    const start = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      10,
      0
    );
    const end = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      11,
      0
    );
    setEditing(null);
    setTitle("");
    setDescription("");
    setStartTime(format(start, "yyyy-MM-dd'T'HH:mm"));
    setEndTime(format(end, "yyyy-MM-dd'T'HH:mm"));
    setCategory("Work");
    setLocation("");
    setColor("#6366F1");
    setIsTimeBlock(false);
    setRecurringRule("");
    setReminderMinutes("15");
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEventItem) => {
    setEditing(ev);
    setTitle(ev.title);
    setDescription(ev.description ?? "");
    setStartTime(format(new Date(ev.startTime), "yyyy-MM-dd'T'HH:mm"));
    setEndTime(format(new Date(ev.endTime), "yyyy-MM-dd'T'HH:mm"));
    setCategory(ev.category);
    setLocation(ev.location ?? "");
    setColor(ev.color);
    setIsTimeBlock(ev.isTimeBlock);
    setRecurringRule(ev.recurringRule ?? "");
    setReminderMinutes(String(ev.reminderMinutes ?? 15));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        description: description || null,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        category,
        location: location || null,
        color,
        isTimeBlock,
        recurringRule: recurringRule || null,
        reminderMinutes: Number(reminderMinutes) || 15,
      };
      const res = await fetch(
        editing ? `/api/calendar/${editing.id}` : "/api/calendar",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        toast({ type: "error", title: data.error ?? "Failed to save event" });
        return;
      }
      toast({
        type: "success",
        title: editing ? "Event updated" : "Event scheduled",
      });
      setModalOpen(false);
      loadEvents();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/calendar/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ type: "info", title: "Event removed" });
      loadEvents();
    }
  };

  const requestAiTimeBlocks = async () => {
    setLoadingSuggestions(true);
    setAiModalOpen(true);
    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "suggest_blocks" }),
      });
      if (res.ok) {
        const data = await res.json();
        setSuggestions(data.suggestions ?? []);
      }
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const approveSuggestion = async (block: SuggestedBlock) => {
    const res = await fetch("/api/calendar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(block),
    });
    if (res.ok) {
      toast({ type: "success", title: `Scheduled "${block.title}"` });
      setSuggestions((prev) =>
        prev.filter((s) => s.linkedTaskId !== block.linkedTaskId)
      );
      loadEvents();
    }
  };

  const navigateRange = (dir: -1 | 1) => {
    if (view === "daily") {
      setCursorDate((d) => (dir === 1 ? addDays(d, 1) : subDays(d, 1)));
    } else if (view === "weekly") {
      setCursorDate((d) => (dir === 1 ? addDays(d, 7) : subDays(d, 7)));
    } else {
      setCursorDate((d) => (dir === 1 ? addMonths(d, 1) : subMonths(d, 1)));
    }
  };

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }).map((_, i) => addDays(start, i));
  }, [cursorDate]);

  const monthDays = useMemo(() => {
    const monthStart = startOfMonth(cursorDate);
    const monthEnd = endOfMonth(cursorDate);
    const start = startOfWeek(monthStart, { weekStartsOn: 1 });
    const end = endOfWeek(monthEnd, { weekStartsOn: 1 });
    const days: Date[] = [];
    let d = start;
    while (d <= end) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [cursorDate]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Smart Calendar</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Time blocking, meeting management, and AI conflict detection.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={requestAiTimeBlocks}>
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            AI Time-Block Planner
          </Button>
          <Button size="sm" onClick={() => openCreate()}>
            <Plus className="w-4 h-4" />
            New Event
          </Button>
        </div>
      </div>

      {conflicts.length > 0 && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold text-amber-300">
              {conflicts.length} Scheduling Conflict
              {conflicts.length > 1 ? "s" : ""} Detected
            </p>
            <p className="text-[var(--text-secondary)] mt-0.5">
              &ldquo;{conflicts[0].eventA}&rdquo; overlaps with &ldquo;
              {conflicts[0].eventB}&rdquo; on{" "}
              {new Date(conflicts[0].startTime).toLocaleDateString()}.
            </p>
          </div>
        </div>
      )}

      {/* Calendar Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigateRange(-1)}
            aria-label="Previous period"
            className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCursorDate(new Date())}
            className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)] text-xs font-medium"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => navigateRange(1)}
            aria-label="Next period"
            className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="ml-2 text-sm font-bold">
            {view === "daily"
              ? format(cursorDate, "EEEE, MMM d, yyyy")
              : format(cursorDate, "MMMM yyyy")}
          </span>
        </div>

        <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)] p-0.5 self-start">
          {(["daily", "weekly", "monthly"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                view === v ? "bg-indigo-500 text-white" : "text-[var(--text-muted)]"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-64 rounded-2xl bg-white/5 animate-pulse" />
      ) : view === "daily" ? (
        <div className="space-y-3">
          {events.filter((e) => isSameDay(new Date(e.startTime), cursorDate))
            .length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Open day"
              description="No events scheduled for this date."
              action={
                <Button onClick={() => openCreate(cursorDate)}>
                  Schedule Event
                </Button>
              }
            />
          ) : (
            events
              .filter((e) => isSameDay(new Date(e.startTime), cursorDate))
              .map((ev) => (
                <GlassCard key={ev.id} hover className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        className="w-2 h-11 rounded-full shrink-0"
                        style={{ backgroundColor: ev.color }}
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold">{ev.title}</h3>
                          {ev.isTimeBlock && (
                            <Badge tone="indigo">Time Block</Badge>
                          )}
                          {ev.recurringRule && (
                            <Badge tone="cyan">
                              <Repeat className="w-3 h-3" /> {ev.recurringRule}
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)] mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {format(new Date(ev.startTime), "p")} –{" "}
                            {format(new Date(ev.endTime), "p")}
                          </span>
                          {ev.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" />
                              {ev.location}
                            </span>
                          )}
                        </div>
                        {ev.description && (
                          <p className="text-xs text-[var(--text-muted)] mt-1.5">
                            {ev.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(ev)}
                        aria-label="Edit event"
                        className="p-1.5 rounded-lg hover:bg-white/10"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(ev.id)}
                        aria-label="Delete event"
                        className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </GlassCard>
              ))
          )}
        </div>
      ) : view === "weekly" ? (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const dayEvents = events.filter((e) =>
              isSameDay(new Date(e.startTime), day)
            );
            const today = isSameDay(day, new Date());
            return (
              <GlassCard
                key={day.toISOString()}
                className={`p-3 min-h-[220px] flex flex-col gap-2 ${
                  today ? "border-indigo-500/60" : ""
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                  <div>
                    <p className="text-[11px] uppercase text-[var(--text-muted)]">
                      {format(day, "EEE")}
                    </p>
                    <p className="text-sm font-bold">{format(day, "d")}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreate(day)}
                    aria-label={`Add event on ${format(day, "MMM d")}`}
                    className="p-1 rounded-lg hover:bg-white/10 text-[var(--text-muted)]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-1.5 flex-1">
                  {dayEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => openEdit(ev)}
                      className="w-full text-left p-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: ev.color }}
                        />
                        <p className="text-[11px] font-semibold truncate">
                          {ev.title}
                        </p>
                      </div>
                      <p className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">
                        {format(new Date(ev.startTime), "HH:mm")}
                      </p>
                    </button>
                  ))}
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <GlassCard className="p-3 sm:p-4 overflow-x-auto">
          <div className="grid grid-cols-7 gap-2 min-w-[600px]">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div
                key={d}
                className="text-center text-[11px] font-semibold text-[var(--text-muted)] pb-2"
              >
                {d}
              </div>
            ))}
            {monthDays.map((day) => {
              const dayEvents = events.filter((e) =>
                isSameDay(new Date(e.startTime), day)
              );
              const inMonth = isSameMonth(day, cursorDate);
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => {
                    setCursorDate(day);
                    setView("daily");
                  }}
                  className={`min-h-[84px] p-2 rounded-xl border text-left transition cursor-pointer ${
                    inMonth
                      ? "border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 hover:border-[var(--border-strong)]"
                      : "border-transparent opacity-40"
                  }`}
                >
                  <span className="text-xs font-semibold">
                    {format(day, "d")}
                  </span>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className="text-[10px] px-1.5 py-0.5 rounded truncate text-white"
                        style={{ backgroundColor: ev.color }}
                      >
                        {ev.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <p className="text-[10px] text-[var(--text-muted)]">
                        +{dayEvents.length - 2} more
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* Event Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Calendar Event" : "Create Calendar Event"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Deep Work Sprint"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Start Time
              </label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">End Time</label>
              <input
                type="datetime-local"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
                Reminder (mins)
              </label>
              <input
                type="number"
                min={0}
                value={reminderMinutes}
                onChange={(e) => setReminderMinutes(e.target.value)}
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
                <option value="#6366F1">Indigo</option>
                <option value="#06B6D4">Cyan</option>
                <option value="#10B981">Emerald</option>
                <option value="#8B5CF6">Violet</option>
                <option value="#F59E0B">Amber</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Location / Link
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Zoom or Office"
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Recurring
              </label>
              <select
                value={recurringRule}
                onChange={(e) => setRecurringRule(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              >
                <option value="">Does not repeat</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={isTimeBlock}
              onChange={(e) => setIsTimeBlock(e.target.checked)}
              className="accent-indigo-500"
            />
            <span>Mark as Deep Work Time Block</span>
          </label>

          <div className="flex items-center justify-between pt-2">
            {editing ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => {
                  handleDelete(editing.id);
                  setModalOpen(false);
                }}
              >
                Delete Event
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {editing ? "Save Changes" : "Schedule Event"}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* AI Time-Block Suggestions Modal */}
      <Modal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title="AI Smart Time-Block Planner"
        description="Proposed open slots today based on your highest-priority pending tasks. Approve individual blocks to add them to your calendar."
      >
        {loadingSuggestions ? (
          <p className="py-8 text-center text-xs text-[var(--text-muted)]">
            Analyzing free slots and task priorities...
          </p>
        ) : suggestions.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--text-muted)]">
            No pending tasks left to schedule today.
          </p>
        ) : (
          <div className="space-y-3">
            {suggestions.map((s) => (
              <div
                key={s.linkedTaskId}
                className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{s.title}</p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {format(new Date(s.startTime), "p")} –{" "}
                    {format(new Date(s.endTime), "p")} • {s.category}
                  </p>
                </div>
                <Button size="sm" onClick={() => approveSuggestion(s)}>
                  Approve
                </Button>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
