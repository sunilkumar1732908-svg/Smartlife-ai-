"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Wallet,
  CheckSquare,
  CalendarDays,
  HeartPulse,
  Flame,
  Target,
  BarChart3,
  Bot,
  ChevronDown,
  Zap,
  Layers,
  TrendingUp,
  Clock,
  Sun,
  Moon,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/providers/theme-provider";

gsap.registerPlugin(ScrollTrigger);

const PREVIEW_TABS = [
  { id: "overview", label: "Smart Overview", icon: Layers },
  { id: "ai", label: "AI Assistant", icon: Bot },
  { id: "finance", label: "Finance OS", icon: Wallet },
  { id: "habits", label: "Habits & Health", icon: Flame },
] as const;

const FAQ_ITEMS = [
  {
    q: "How does SmartLife AI keep my financial and personal data private?",
    a: "Every user workspace is isolated at the PostgreSQL database level with strict session authentication. Your personal data is never shared across users, and you can export or delete your entire account at any time.",
  },
  {
    q: "Do I need an OpenAI API key to use SmartLife AI?",
    a: "SmartLife AI works immediately out of the box with its built-in data-grounded intelligence engine. When you configure an OpenAI API key on the server, it upgrades seamlessly to live GPT-powered streaming and natural language planning.",
  },
  {
    q: "Can I try SmartLife AI without creating a full account first?",
    a: "Yes. On the sign-in page, you can launch the instant Demo Workspace pre-populated with clearly labeled sample data across tasks, finances, habits, health, and goals.",
  },
  {
    q: "Does SmartLife AI support both dark and light themes and multiple currencies?",
    a: "Yes. You can switch between our obsidian dark theme and crisp light theme anytime, and configure USD, INR, EUR, GBP, CAD, AUD, or JPY along with your preferred timezone.",
  },
];

export function LandingPageClient() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] =
    useState<(typeof PREVIEW_TABS)[number]["id"]>("overview");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoLoading, setDemoLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".gsap-reveal", {
        y: 26,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".gsap-reveal",
          start: "top 88%",
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const handleDemoLaunch = async () => {
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (res.ok) {
        router.push("/dashboard");
      } else {
        router.push("/login");
      }
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div ref={containerRef} className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]">
            <a href="#features" className="hover:text-[var(--text-primary)] transition">
              Features
            </a>
            <a href="#ai-showcase" className="hover:text-[var(--text-primary)] transition">
              AI Assistant
            </a>
            <a href="#pricing" className="hover:text-[var(--text-primary)] transition">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[var(--text-primary)] transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)] text-[var(--text-primary)]"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-500" />
              )}
            </button>
            <Link
              href="/login"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            >
              Sign In
            </Link>
            <Link href="/register">
              <Button size="sm">Get Started Free</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* 1. HERO SECTION */}
      <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-cyan-400 mb-4"
          >
            Your Life. Organized. Optimized. Intelligent.
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-[var(--text-primary)] max-w-4xl mx-auto leading-[1.06]"
          >
            Take Control of Your Life with AI.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="mt-6 text-base sm:text-xl text-[var(--text-muted)] max-w-2xl mx-auto leading-relaxed"
          >
            One intelligent platform to manage your finances, productivity,
            health, goals, and everyday life.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
          >
            <Link href="/register">
              <Button size="lg">
                Get Started Free
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" size="lg">
                Explore Features
              </Button>
            </a>
            <Button
              variant="secondary"
              size="lg"
              loading={demoLoading}
              onClick={handleDemoLaunch}
            >
              <Sparkles className="w-4 h-4" />
              Try Live Demo Workspace
            </Button>
          </motion.div>

          {/* Interactive Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.55 }}
            className="mt-14 glass-card rounded-3xl p-3 sm:p-5 border border-[var(--border-strong)] max-w-5xl mx-auto text-left"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)] px-2">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                <span className="ml-2 text-xs font-mono text-[var(--text-muted)]">
                  smartlife.ai/dashboard
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PREVIEW_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                        isActive
                          ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/25"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/5"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 sm:p-5 min-h-[290px]">
              <AnimatePresence mode="wait">
                {activeTab === "overview" && (
                  <motion.div
                    key="overview"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="grid grid-cols-1 md:grid-cols-3 gap-4"
                  >
                    <div className="rounded-2xl bg-[var(--bg-secondary)]/80 border border-[var(--border-subtle)] p-4">
                      <p className="text-xs text-[var(--text-muted)]">
                        Monthly Net Cash Flow
                      </p>
                      <p className="text-2xl font-bold tabular-nums mt-1 text-emerald-400">
                        +$4,701.60
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-2">
                        Income $7,350 • Expenses $2,648.40
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-secondary)]/80 border border-[var(--border-subtle)] p-4">
                      <p className="text-xs text-[var(--text-muted)]">
                        Daily Execution
                      </p>
                      <p className="text-2xl font-bold tabular-nums mt-1 text-indigo-400">
                        85% Complete
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-2">
                        2 deep-work blocks scheduled before 1 PM
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-secondary)]/80 border border-[var(--border-subtle)] p-4">
                      <p className="text-xs text-[var(--text-muted)]">
                        Habit Streak & Recovery
                      </p>
                      <p className="text-2xl font-bold tabular-nums mt-1 text-cyan-400">
                        9-Day Streak
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-2">
                        7.6h avg sleep • 8,400 steps today
                      </p>
                    </div>
                    <div className="md:col-span-3 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-cyan-500/10 border border-[var(--border-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <Sparkles className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold">
                            SmartLife AI Daily Briefing
                          </p>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            &ldquo;You have a 90-minute open window at 2:00 PM — ideal
                            for finalizing your Q1 Product Strategy Deck.&rdquo;
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/10 shrink-0">
                        Interactive Preview
                      </span>
                    </div>
                  </motion.div>
                )}

                {activeTab === "ai" && (
                  <motion.div
                    key="ai"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="space-y-3"
                  >
                    <div className="ml-auto max-w-md rounded-2xl bg-indigo-500 text-white px-4 py-2.5 text-sm">
                      &ldquo;Plan my day around my energy peaks and check if I&apos;m
                      on track for my food budget.&rdquo;
                    </div>
                    <div className="max-w-2xl rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-4 text-sm space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400">
                        <Bot className="w-4 h-4" /> SmartLife AI Assistant
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                        1. <strong>9:00–11:00 AM:</strong> Deep Work on Q1
                        Strategy Deck (Critical priority).
                        <br />
                        2. <strong>Food Budget:</strong> You&apos;ve spent $142.50 of
                        your $550.00 monthly limit (26%). You have $407.50
                        remaining.
                      </p>
                      <div className="pt-2 flex flex-wrap gap-2">
                        <span className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          Action Ready: Block 2:00 PM Focus Time
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === "finance" && (
                  <motion.div
                    key="finance"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    <div className="rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-4 space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Category Budgets
                      </p>
                      {[
                        { name: "Food & Groceries", pct: 26, color: "bg-emerald-400" },
                        { name: "Bills & Utilities", pct: 62, color: "bg-cyan-400" },
                        { name: "Transportation", pct: 34, color: "bg-indigo-400" },
                      ].map((b) => (
                        <div key={b.name} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>{b.name}</span>
                            <span className="tabular-nums">{b.pct}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${b.color}`}
                              style={{ width: `${b.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-4 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Savings Projection
                        </p>
                        <p className="text-2xl font-bold mt-2 tabular-nums">
                          $9,750 / $15,000
                        </p>
                        <p className="text-xs text-[var(--text-muted)] mt-1">
                          Emergency & Opportunity Fund is 65% complete.
                        </p>
                      </div>
                      <p className="text-[11px] text-cyan-400 mt-4">
                        AI Insight: Maintaining your current savings rate reaches
                        100% 3 weeks ahead of deadline.
                      </p>
                    </div>
                  </motion.div>
                )}

                {activeTab === "habits" && (
                  <motion.div
                    key="habits"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="space-y-4"
                  >
                    <p className="text-xs text-[var(--text-muted)]">
                      30-Day Habit Consistency Matrix
                    </p>
                    <div className="grid grid-cols-10 sm:grid-cols-15 gap-1.5">
                      {Array.from({ length: 30 }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-5 rounded-md ${
                            idx % 7 === 4
                              ? "bg-white/10"
                              : idx % 3 === 0
                              ? "bg-emerald-400/80"
                              : "bg-indigo-500/75"
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
                      <span>Morning Deep Focus: 6-day streak</span>
                      <span>2.5L Hydration: 9-day streak</span>
                      <span>Evening Reading: 4-day streak</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. WHY SMARTLIFE AI */}
      <section className="py-16 px-4 sm:px-6 border-t border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-10 gsap-reveal">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Stop juggling six disconnected apps.
            </h2>
            <p className="text-[var(--text-muted)] mt-3">
              Your calendar affects your workouts. Your habits shape your
              budget. SmartLife AI connects every dimension of your daily
              execution in one coherent system.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Zap,
                title: "Context-Aware AI",
                desc: "Ask questions across your real tasks, spending, habits, and calendar—and approve structured actions safely.",
              },
              {
                icon: ShieldCheck,
                title: "Private by Design",
                desc: "Strict user-level database isolation, server-only AI keys, and transparent data export & deletion controls.",
              },
              {
                icon: TrendingUp,
                title: "Measurable Momentum",
                desc: "Turn abstract ambitions into weekly milestones, time blocks, and verifiable daily progress.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="gsap-reveal glass-card rounded-2xl p-6"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold">{item.title}</h3>
                  <p className="text-sm text-[var(--text-muted)] mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. CORE FEATURES */}
      <section id="features" className="py-20 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12 gsap-reveal">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Every module built for daily clarity
            </h2>
            <p className="text-[var(--text-muted)] mt-3">
              Ten tightly integrated workspaces powered by real PostgreSQL
              persistence and intelligent analytics.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Bot,
                title: "SmartLife AI Assistant",
                desc: "Conversational copilot with streaming responses, file analysis, and action confirmation.",
              },
              {
                icon: CheckSquare,
                title: "Smart Task Manager",
                desc: "List, drag-and-drop Kanban, calendar sync, subtasks, and priority triage.",
              },
              {
                icon: CalendarDays,
                title: "Smart Calendar",
                desc: "Daily, weekly, and monthly scheduling with conflict detection and AI time-blocking.",
              },
              {
                icon: Wallet,
                title: "Personal Finance",
                desc: "Cash flow tracking, category budgets, spending alerts, and AI savings strategies.",
              },
              {
                icon: HeartPulse,
                title: "Health & Fitness",
                desc: "Steps, sleep, hydration, weight, calories, and structured workout logs.",
              },
              {
                icon: Flame,
                title: "Habit Tracker",
                desc: "Daily check-ins, streaks, circular completion rings, and GitHub-style heatmaps.",
              },
              {
                icon: Target,
                title: "Goals & AI Planner",
                desc: "Break bold financial or fitness goals into editable monthly and weekly milestones.",
              },
              {
                icon: BarChart3,
                title: "Personal Analytics",
                desc: "Data-backed insights across productivity, spending rate, and lifestyle consistency.",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="gsap-reveal glass-card glass-card-hover rounded-2xl p-5"
                >
                  <Icon className="w-5 h-5 text-cyan-400 mb-3" />
                  <h3 className="font-bold text-base">{f.title}</h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4, 5, 6, 7 SHOWCASES */}
      <section
        id="ai-showcase"
        className="py-16 px-4 sm:px-6 border-t border-[var(--border-subtle)]"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="glass-card rounded-3xl p-7 flex flex-col justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                AI Assistant Showcase
              </span>
              <h3 className="text-2xl font-bold mt-2">
                Ask anything. Approve every change.
              </h3>
              <p className="text-sm text-[var(--text-muted)] mt-2">
                Ask SmartLife AI to plan your day, audit monthly dining spend,
                or create a 4-day strength split. Every database action asks for
                your explicit confirmation first.
              </p>
            </div>
            <div className="mt-6 space-y-2.5">
              {[
                "\"Plan my day and resolve calendar conflicts.\"",
                "\"How much did I spend on Food this month?\"",
                "\"I want to save ₹1,00,000 in 12 months.\"",
              ].map((prompt) => (
                <div
                  key={prompt}
                  className="rounded-xl px-4 py-2.5 text-xs font-mono bg-[var(--bg-secondary)] border border-[var(--border-subtle)]"
                >
                  {prompt}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="glass-card rounded-3xl p-6">
              <Wallet className="w-6 h-6 text-emerald-400 mb-3" />
              <h4 className="text-lg font-bold">Finance Management</h4>
              <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
                Separate actual logged balances from forecasts. Track 10
                expense categories, budget utilization bars, and recurring bills.
              </p>
            </div>
            <div className="glass-card rounded-3xl p-6">
              <Clock className="w-6 h-6 text-indigo-400 mb-3" />
              <h4 className="text-lg font-bold">Productivity & Calendar</h4>
              <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
                Drag tasks across Kanban columns, schedule deep-work blocks, and
                spot overlapping calendar events automatically.
              </p>
            </div>
            <div className="glass-card rounded-3xl p-6 sm:col-span-2">
              <HeartPulse className="w-6 h-6 text-cyan-400 mb-3" />
              <h4 className="text-lg font-bold">Health & Habit Tracking</h4>
              <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
                Clearly distinguish manual check-ins from connected device logs,
                monitor sleep and hydration trends, and visualize streaks on a
                year-round contribution grid.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. HOW IT WORKS */}
      <section className="py-16 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-10">
            How SmartLife AI Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                title: "Personalize Your OS",
                desc: "Set your currency, timezone, focus areas, and primary goals during a 60-second onboarding.",
              },
              {
                step: "02",
                title: "Capture Life Effortlessly",
                desc: "Log tasks, expenses, workouts, and daily habits in seconds—or ask the AI assistant to draft them.",
              },
              {
                step: "03",
                title: "Compound Daily Insights",
                desc: "Receive data-grounded recommendations, conflict alerts, and clear progress metrics every morning.",
              },
            ].map((s) => (
              <div key={s.step} className="glass-card rounded-2xl p-6">
                <span className="text-xs font-mono font-bold text-cyan-400">
                  STEP {s.step}
                </span>
                <h3 className="text-lg font-bold mt-2">{s.title}</h3>
                <p className="text-sm text-[var(--text-muted)] mt-2">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. PRICING */}
      <section
        id="pricing"
        className="py-20 px-4 sm:px-6 border-t border-[var(--border-subtle)]"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold">
              Simple, transparent plans
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-2">
              Start free with full local & cloud life management. Upgrade only
              when you want expanded AI capacity.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              {
                name: "Free",
                price: "$0",
                period: "/month",
                desc: "Complete personal organization across all 10 modules.",
                features: [
                  "Unlimited Tasks, Habits & Goals",
                  "Personal Finance & Budget Tracking",
                  "Smart Calendar & Health Logs",
                  "Built-in Data-Grounded Assistant",
                ],
                cta: "Start Free",
                highlighted: false,
              },
              {
                name: "Pro",
                price: "$14",
                period: "/month",
                desc: "Accelerated daily planning & deeper AI intelligence.",
                features: [
                  "Everything in Free",
                  "OpenAI Streaming Copilot & File Analysis",
                  "Automated AI Goal Roadmaps",
                  "Priority Analytics & CSV/JSON Exports",
                ],
                cta: "Get Started with Pro",
                highlighted: true,
              },
              {
                name: "Premium",
                price: "$29",
                period: "/month",
                desc: "Maximum intelligence for founders, executives & creators.",
                features: [
                  "Everything in Pro",
                  "Extended AI Context Memory",
                  "Custom Schedule Optimization",
                  "Early Access to Integrations",
                ],
                cta: "Choose Premium",
                highlighted: false,
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`glass-card rounded-3xl p-7 flex flex-col justify-between ${
                  plan.highlighted
                    ? "border-indigo-500/60 shadow-xl shadow-indigo-500/10"
                    : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500 text-white">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {plan.period}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-2">
                    {plan.desc}
                  </p>
                  <ul className="mt-6 space-y-2.5">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link href="/register" className="mt-7 block">
                  <Button
                    variant={plan.highlighted ? "primary" : "outline"}
                    className="w-full"
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. FAQ */}
      <section id="faq" className="py-16 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="glass-card rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    aria-expanded={open}
                    className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-semibold cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--text-muted)] transition-transform ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. FINAL CTA */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto glass-card rounded-3xl p-8 sm:p-12 text-center border border-[var(--border-strong)]">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            One AI. One Dashboard. One Smarter Life.
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-muted)] mt-3 max-w-xl mx-auto">
            Create your free SmartLife AI workspace in seconds or explore the
            interactive demo environment right now.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/register">
              <Button size="lg">Get Started Free</Button>
            </Link>
            <Button
              variant="outline"
              size="lg"
              loading={demoLoading}
              onClick={handleDemoLaunch}
            >
              Launch Demo Workspace
            </Button>
          </div>
        </div>
      </section>

      {/* 12. FOOTER */}
      <footer className="border-t border-[var(--border-subtle)] py-10 px-4 sm:px-6 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <BrandLogo />
          <p>
            © 2026 SmartLife AI. Your Life. Organized. Optimized. Intelligent.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-[var(--text-primary)]">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-[var(--text-primary)]">
              Create Account
            </Link>
            <a href="#features" className="hover:text-[var(--text-primary)]">
              Features
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
