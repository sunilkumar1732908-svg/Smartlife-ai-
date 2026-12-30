"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Sliders,
  Shield,
  CreditCard,
  Download,
  Trash2,
  Sun,
  Moon,
  Bell,
  Database,
} from "lucide-react";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useTheme } from "@/components/providers/theme-provider";
import { useToast } from "@/components/providers/toast-provider";

interface SessionInfo {
  id: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  lastSeen: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [planTier, setPlanTier] = useState("FREE");
  const [fullName, setFullName] = useState("");
  const [occupation, setOccupation] = useState("");
  const [location, setLocation] = useState("");
  const [weatherCity, setWeatherCity] = useState("");
  const [bio, setBio] = useState("");

  const [currency, setCurrency] = useState("USD");
  const [timezone, setTimezone] = useState("UTC");
  const [dateFormat, setDateFormat] = useState("MMM d, yyyy");
  const [language, setLanguage] = useState("en");

  const [notifPrefs, setNotifPrefs] = useState({
    taskReminders: true,
    calendarReminders: true,
    budgetAlerts: true,
    habitReminders: true,
    goalDeadlines: true,
    aiRecommendations: true,
    emailDigest: false,
  });

  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setEmail(data.user.email);
        setPlanTier(data.user.planTier);
        setFullName(data.profile?.fullName ?? "");
        setOccupation(data.profile?.occupation ?? "");
        setLocation(data.profile?.location ?? "");
        setWeatherCity(data.profile?.weatherCity ?? "");
        setBio(data.profile?.bio ?? "");
        setCurrency(data.preferences?.currency ?? "USD");
        setTimezone(data.preferences?.timezone ?? "UTC");
        setDateFormat(data.preferences?.dateFormat ?? "MMM d, yyyy");
        setLanguage(data.preferences?.language ?? "en");
        if (data.preferences?.notificationPrefs) {
          setNotifPrefs((prev) => ({
            ...prev,
            ...data.preferences.notificationPrefs,
          }));
        }
        setSessions(data.sessions ?? []);
        setCurrentSessionId(data.currentSessionId ?? "");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  const saveProfileAndPrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        occupation,
        location,
        weatherCity,
        bio,
        theme,
        currency,
        timezone,
        dateFormat,
        language,
        notificationPrefs: notifPrefs,
      }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Profile & preferences updated" });
      router.refresh();
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change_password",
        currentPassword,
        newPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: data.error ?? "Password update failed" });
      return;
    }
    toast({ type: "success", title: "Password changed successfully" });
    setCurrentPassword("");
    setNewPassword("");
  };

  const revokeSession = async (sessionId: string) => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_session", sessionId }),
    });
    if (res.ok) {
      toast({ type: "info", title: "Session revoked" });
      loadSettings();
    }
  };

  const handleSampleAction = async (
    action: "clear_sample_data" | "load_sample_data"
  ) => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      toast({
        type: "success",
        title:
          action === "clear_sample_data"
            ? "Sample data cleared"
            : "Sample starter data loaded",
      });
    }
  };

  const handleDeleteAccount = async () => {
    const res = await fetch("/api/settings", { method: "DELETE" });
    if (res.ok) {
      toast({ type: "info", title: "Account permanently deleted" });
      router.push("/");
      router.refresh();
    }
  };

  if (loading) {
    return <div className="h-72 rounded-2xl bg-white/5 animate-pulse" />;
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Settings & Personalization
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          Manage your profile, theme, currency, notification preferences, and
          account security.
        </p>
      </div>

      <form onSubmit={saveProfileAndPrefs} className="space-y-6">
        {/* Profile */}
        <GlassCard className="space-y-4">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold">Profile Settings</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={email}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)]/50 border border-[var(--border-subtle)] text-sm text-[var(--text-muted)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Occupation
              </label>
              <input
                type="text"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                placeholder="Product Designer, Engineer..."
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Weather City (Dashboard Weather Widget)
              </label>
              <input
                type="text"
                value={weatherCity}
                onChange={(e) => setWeatherCity(e.target.value)}
                placeholder="e.g., San Francisco or Mumbai"
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Bio</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
        </GlassCard>

        {/* Preferences */}
        <GlassCard className="space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold">Theme & Regional Preferences</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Theme</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`h-10 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                    theme === "dark"
                      ? "bg-indigo-500 border-indigo-500 text-white"
                      : "border-[var(--border-subtle)]"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" /> Dark
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`h-10 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                    theme === "light"
                      ? "bg-indigo-500 border-indigo-500 text-white"
                      : "border-[var(--border-subtle)]"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" /> Light
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              >
                <option value="USD">USD ($)</option>
                <option value="INR">INR (₹)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
                <option value="JPY">JPY (¥)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              >
                <option value="en">English</option>
                <option value="es">Español</option>
                <option value="fr">Français</option>
                <option value="de">Deutsch</option>
                <option value="hi">हिन्दी</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Time Zone
              </label>
              <input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
          </div>
        </GlassCard>

        {/* Notification Preferences */}
        <GlassCard className="space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold">Notification Preferences</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {[
              { key: "taskReminders", label: "Task Deadlines & Overdue Alerts" },
              { key: "calendarReminders", label: "Calendar Event Reminders" },
              { key: "budgetAlerts", label: "Monthly Budget Threshold Alerts" },
              { key: "habitReminders", label: "Daily Habit Streak Nudges" },
              { key: "goalDeadlines", label: "Goal Milestone Checkpoints" },
              { key: "aiRecommendations", label: "AI Daily Recommendations" },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/40 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={
                    notifPrefs[item.key as keyof typeof notifPrefs] ?? true
                  }
                  onChange={(e) =>
                    setNotifPrefs({
                      ...notifPrefs,
                      [item.key]: e.target.checked,
                    })
                  }
                  className="accent-indigo-500"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
          <div className="flex justify-end">
            <Button type="submit">Save Profile & Preferences</Button>
          </div>
        </GlassCard>
      </form>

      {/* Subscription Plan Architecture */}
      <GlassCard className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-violet-400" />
            <h2 className="text-sm font-bold">Subscription Architecture</h2>
          </div>
          <Badge tone="indigo">Current: {planTier}</Badge>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[
            {
              tier: "FREE",
              price: "$0/mo",
              detail: "Full personal OS + local data-grounded AI intelligence.",
            },
            {
              tier: "PRO",
              price: "$14/mo",
              detail: "Live OpenAI GPT streaming, goal roadmaps & priority exports.",
            },
            {
              tier: "PREMIUM",
              price: "$29/mo",
              detail: "Extended AI memory, automated schedule optimization & API hooks.",
            },
          ].map((p) => (
            <div
              key={p.tier}
              className={`p-4 rounded-2xl border ${
                planTier === p.tier
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-[var(--border-subtle)] bg-[var(--bg-primary)]/40"
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span>{p.tier}</span>
                <span>{p.price}</span>
              </div>
              <p className="text-[var(--text-muted)] mt-2">{p.detail}</p>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">
          Billing checkout is intentionally disabled until a live payment
          provider (e.g. Stripe) is connected in production.
        </p>
      </GlassCard>

      {/* Privacy, Data & Security */}
      <GlassCard className="space-y-5">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-rose-400" />
          <h2 className="text-sm font-bold">Privacy, Security & Data Control</h2>
        </div>

        <form
          onSubmit={handlePasswordChange}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium mb-1">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              New Password
            </label>
            <input
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
            />
          </div>
          <Button type="submit" variant="outline">
            Update Password
          </Button>
        </form>

        {/* Active Sessions */}
        <div className="space-y-2">
          <p className="text-xs font-semibold">Active Sessions</p>
          {sessions.map((s) => (
            <div
              key={s.id}
              className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/40 flex items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <p className="font-medium truncate">
                  {s.userAgent || "Web Browser"}{" "}
                  {s.id === currentSessionId && (
                    <Badge tone="emerald">Current</Badge>
                  )}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  IP: {s.ipAddress} • Last active:{" "}
                  {new Date(s.lastSeen).toLocaleString()}
                </p>
              </div>
              {s.id !== currentSessionId && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => revokeSession(s.id)}
                >
                  Revoke
                </Button>
              )}
            </div>
          ))}
        </div>

        {/* Data Export, Sample Management & Account Deletion */}
        <div className="flex flex-wrap gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <a href="/api/settings?export=json">
            <Button type="button" variant="outline" size="sm">
              <Download className="w-3.5 h-3.5" />
              Export All Data (JSON)
            </Button>
          </a>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleSampleAction("load_sample_data")}
          >
            <Database className="w-3.5 h-3.5" />
            Load Sample Data
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleSampleAction("clear_sample_data")}
          >
            Clear Sample Data
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Account
          </Button>
        </div>
      </GlassCard>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Permanently Delete Account?"
        description="This immediately erases your user profile, tasks, finances, habits, goals, health records, and AI conversations from PostgreSQL."
      >
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteAccount}>
            Yes, Permanently Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
