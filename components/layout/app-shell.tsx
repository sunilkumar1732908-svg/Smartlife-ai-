"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  Sparkles,
  CheckSquare,
  CalendarDays,
  Wallet,
  HeartPulse,
  Flame,
  Target,
  BarChart3,
  Settings,
  Search,
  Bell,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Menu,
  X,
  CheckCheck,
  ArrowUpRight,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useTheme } from "@/components/providers/theme-provider";
import { useToast } from "@/components/providers/toast-provider";
import { cn } from "@/lib/utils/cn";

export interface AppShellUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  currency: string;
  planTier: string;
  theme: string;
}

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  actionUrl?: string | null;
  createdAt: string;
}

interface SearchResult {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  href: string;
}

const NAV_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "AI Assistant", href: "/dashboard/assistant", icon: Sparkles },
  { label: "My Tasks", href: "/dashboard/tasks", icon: CheckSquare },
  { label: "Smart Calendar", href: "/dashboard/calendar", icon: CalendarDays },
  { label: "Finance Manager", href: "/dashboard/finance", icon: Wallet },
  { label: "Health & Fitness", href: "/dashboard/health", icon: HeartPulse },
  { label: "Habit Tracker", href: "/dashboard/habits", icon: Flame },
  { label: "Goals & Planning", href: "/dashboard/goals", icon: Target },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

const MOBILE_BOTTOM_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Tasks", href: "/dashboard/tasks", icon: CheckSquare },
  { label: "AI", href: "/dashboard/assistant", icon: Sparkles },
  { label: "Finance", href: "/dashboard/finance", icon: Wallet },
];

export function AppShell({
  user,
  children,
}: {
  user: AppShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme, toggleTheme } = useTheme();
  const { toast } = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user.theme === "light" || user.theme === "dark") {
      const saved = window.localStorage.getItem("smartlife-theme");
      if (!saved) setTheme(user.theme);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.theme]);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/notifications")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || cancelled) return;
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = setTimeout(async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }
      setSearching(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(searchQuery.trim())}`
        );
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results ?? []);
        }
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  const handleToggleTheme = async () => {
    const next = theme === "dark" ? "light" : "dark";
    toggleTheme();
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: next }),
    }).catch(() => null);
  };

  const handleMarkAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    fetchNotifications();
  };

  const handleMarkOneRead = async (id: string, actionUrl?: string | null) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, read: true }),
    });
    setNotifOpen(false);
    fetchNotifications();
    if (actionUrl) router.push(actionUrl);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast({ type: "info", title: "Signed out safely" });
    router.push("/login");
    router.refresh();
  };

  const initials = user.fullName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex w-full overflow-x-hidden">
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Primary Sidebar"
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)]/85 backdrop-blur-xl transition-all duration-200 sticky top-0 h-screen z-30",
          collapsed ? "w-[76px]" : "w-[256px]"
        )}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
          <Link href="/dashboard" className="focus-visible:outline-none">
            <BrandLogo compact={collapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/10 transition"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  active
                    ? "text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/5",
                  collapsed && "justify-center px-2"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-500/90 to-violet-500/80 shadow-md shadow-indigo-500/25"
                  />
                )}
                <Icon className="w-[18px] h-[18px] relative z-10 shrink-0" />
                {!collapsed && (
                  <span className="relative z-10 truncate">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
          {!collapsed && (
            <div className="rounded-xl p-3 bg-gradient-to-br from-indigo-500/15 via-violet-500/10 to-cyan-500/10 border border-[var(--border-subtle)]">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[var(--text-primary)]">
                  {user.planTier} Plan
                </span>
                <span className="text-cyan-400">Active</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                Currency: {user.currency}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition",
              collapsed && "justify-center"
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Header */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/80 backdrop-blur-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)] text-[var(--text-primary)]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="lg:hidden">
              <BrandLogo compact />
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open global search"
              className="hidden sm:flex items-center justify-between gap-6 h-10 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)] hover:border-[var(--border-strong)] text-xs text-[var(--text-muted)] transition w-64 md:w-80"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span>Search tasks, finance, goals...</span>
              </span>
              <kbd className="px-1.5 py-0.5 text-[10px] rounded bg-white/10 font-mono">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="sm:hidden p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)] text-[var(--text-primary)]"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)] transition"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-500" />
              )}
            </button>

            {/* Notification Center */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Open notifications"
                className="relative p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)] transition"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] shadow-2xl p-3 z-40"
                  >
                    <div className="flex items-center justify-between px-2 py-1.5 border-b border-[var(--border-subtle)]">
                      <span className="text-sm font-semibold">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                      {notifications.length === 0 ? (
                        <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                          You are all caught up.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleMarkOneRead(n.id, n.actionUrl)}
                            className={cn(
                              "w-full text-left p-3 hover:bg-white/5 transition flex items-start gap-2.5",
                              !n.read && "bg-indigo-500/5"
                            )}
                          >
                            <span
                              className={cn(
                                "w-2 h-2 rounded-full mt-1.5 shrink-0",
                                n.read ? "bg-slate-600" : "bg-cyan-400"
                              )}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[var(--text-primary)]">
                                {n.title}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 line-clamp-2">
                                {n.message}
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              href="/dashboard/settings"
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-surface)] hover:border-[var(--border-strong)] transition"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 text-white text-xs font-bold flex items-center justify-center">
                {initials || "SL"}
              </div>
              <span className="hidden md:inline text-xs font-medium max-w-[110px] truncate">
                {user.fullName}
              </span>
            </Link>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 backdrop-blur-xl px-2 py-1.5 flex items-center justify-around"
      >
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium transition",
                active ? "text-indigo-400" : "text-[var(--text-muted)]"
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium text-[var(--text-muted)]"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Slide-Over Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="relative z-10 w-72 max-w-[85vw] bg-[var(--bg-secondary)] border-r border-[var(--border-subtle)] h-full flex flex-col p-4"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto py-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition",
                        active
                          ? "bg-indigo-500 text-white"
                          : "text-[var(--text-secondary)] hover:bg-white/5"
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Global Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Global search"
            className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSearchOpen(false)}
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -12 }}
              className="relative z-10 w-full max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
                <Search className="w-4 h-4 text-[var(--text-muted)]" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks, events, transactions, habits, goals..."
                  className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="text-xs px-2 py-1 rounded-lg bg-white/10 text-[var(--text-muted)]"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto p-2">
                {searching && (
                  <p className="p-4 text-center text-xs text-[var(--text-muted)]">
                    Searching SmartLife workspace...
                  </p>
                )}
                {!searching && searchQuery.trim() && searchResults.length === 0 && (
                  <p className="p-6 text-center text-xs text-[var(--text-muted)]">
                    No matching records found for &ldquo;{searchQuery}&rdquo;.
                  </p>
                )}
                {!searchQuery.trim() && (
                  <div className="p-3 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] px-2 mb-2">
                      Quick Jump
                    </p>
                    {NAV_ITEMS.slice(0, 6).map((item) => (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          router.push(item.href);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs hover:bg-white/5 text-left"
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.map((res) => (
                  <button
                    key={`${res.type}-${res.id}`}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(res.href);
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 text-left transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {res.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {res.subtitle}
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 shrink-0">
                      {res.type}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
