"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Sparkles, Check, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";

const FOCUS_OPTIONS = [
  { id: "productivity", label: "Deep Productivity & Tasks" },
  { id: "finance", label: "Personal Finance & Savings" },
  { id: "health", label: "Health, Sleep & Workouts" },
  { id: "habits", label: "Daily Habits & Streaks" },
  { id: "goals", label: "Long-Term Goals & Milestones" },
  { id: "calendar", label: "Smart Calendar & Time Blocking" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [weatherCity, setWeatherCity] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [timezone, setTimezone] = useState(
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "UTC"
  );
  const [productivityStyle, setProductivityStyle] = useState("balanced");
  const [focusAreas, setFocusAreas] = useState<string[]>([
    "productivity",
    "finance",
    "health",
  ]);
  const [primaryGoalTitle, setPrimaryGoalTitle] = useState("");
  const [includeSampleData, setIncludeSampleData] = useState(true);

  const toggleFocus = (id: string) => {
    setFocusAreas((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const finishOnboarding = async (skipOptional = false) => {
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim() || undefined,
          weatherCity: skipOptional ? undefined : weatherCity.trim() || undefined,
          currency,
          timezone,
          productivityStyle,
          focusAreas: focusAreas.length ? focusAreas : ["productivity"],
          primaryGoalTitle: skipOptional
            ? undefined
            : primaryGoalTitle.trim() || undefined,
          includeSampleData,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast({
          type: "error",
          title: "Could not save preferences",
          description: data.error,
        });
        return;
      }

      toast({
        type: "success",
        title: "Your SmartLife OS is ready!",
      });
      router.push("/dashboard");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl glass-card rounded-3xl p-7 sm:p-9 border border-[var(--border-strong)]"
      >
        <div className="flex items-center justify-between mb-6">
          <BrandLogo />
          <button
            type="button"
            onClick={() => finishOnboarding(true)}
            className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Skip optional setup
          </button>
        </div>

        {/* Step Progress */}
        <div className="flex items-center gap-2 mb-6">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s <= step ? "bg-indigo-500" : "bg-white/10"
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">Personalize your profile</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Tell SmartLife AI how to format your dates, currency, and daily
              briefings.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1.5">
                Preferred Name (optional)
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="How should SmartLife greet you?"
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">
                  Preferred Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm"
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
                <label className="block text-xs font-medium mb-1.5">
                  City for Weather (optional)
                </label>
                <input
                  type="text"
                  value={weatherCity}
                  onChange={(e) => setWeatherCity(e.target.value)}
                  placeholder="e.g., Bengaluru or London"
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                Time Zone
              </label>
              <input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <Button onClick={() => setStep(2)}>
                Continue <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">Focus areas & work rhythm</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Select the areas you want SmartLife AI to prioritize on your
              dashboard.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FOCUS_OPTIONS.map((opt) => {
                const selected = focusAreas.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleFocus(opt.id)}
                    className={`p-3 rounded-xl border text-left text-xs font-medium flex items-center justify-between transition cursor-pointer ${
                      selected
                        ? "border-indigo-500 bg-indigo-500/15 text-[var(--text-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {selected && <Check className="w-4 h-4 text-indigo-400" />}
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                Productivity Style
              </label>
              <select
                value={productivityStyle}
                onChange={(e) => setProductivityStyle(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="deep_work">Deep Work Blocks (90m+)</option>
                <option value="balanced">Balanced Schedule & Breaks</option>
                <option value="sprint">Pomodoro / High-Cadence Sprints</option>
                <option value="flexible">Flexible Task Queue</option>
              </select>
            </div>

            <div className="pt-2 flex justify-between">
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={() => setStep(3)}>
                Continue <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">Set your first goal</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Optionally define an anchor goal and choose whether to pre-load
              labeled starter sample data.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1.5">
                Primary Goal (optional)
              </label>
              <input
                type="text"
                value={primaryGoalTitle}
                onChange={(e) => setPrimaryGoalTitle(e.target.value)}
                placeholder="e.g., Save $10,000 emergency fund or Run 5K"
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm"
              />
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={includeSampleData}
                onChange={(e) => setIncludeSampleData(e.target.checked)}
                className="mt-1 accent-indigo-500"
              />
              <div>
                <p className="text-xs font-semibold">
                  Include clearly labeled sample starter data
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Pre-populates realistic sample tasks, transactions, habits, and
                  health entries so every chart works immediately (you can clear
                  sample data anytime in Settings).
                </p>
              </div>
            </label>

            <div className="pt-2 flex justify-between">
              <Button variant="ghost" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button loading={saving} onClick={() => finishOnboarding(false)}>
                <Sparkles className="w-4 h-4" />
                Enter SmartLife Dashboard
              </Button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
