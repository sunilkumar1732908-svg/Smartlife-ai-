"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Sparkles, Mail, Lock, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";
import { loginSchema } from "@/lib/validations/schemas";

type LoginForm = z.infer<typeof loginSchema>;

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [demoLoading, setDemoLoading] = useState(false);

  const errorParam = searchParams.get("error");
  const redirectParam = searchParams.get("redirect") || "/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({
        type: "error",
        title: "Sign in failed",
        description: data.error ?? "Check your credentials and try again.",
      });
      return;
    }
    toast({ type: "success", title: "Welcome back to SmartLife AI" });
    router.push(
      data.user?.onboardingCompleted ? redirectParam : "/onboarding"
    );
    router.refresh();
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (res.ok) {
        toast({
          type: "success",
          title: "Demo Workspace ready",
          description: "Loaded clearly labeled sample data across all modules.",
        });
        router.push("/dashboard");
        router.refresh();
      } else {
        toast({ type: "error", title: "Could not start demo workspace" });
      }
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md glass-card rounded-3xl p-7 sm:p-8 border border-[var(--border-strong)]"
      >
        <div className="flex items-center justify-between mb-6">
          <Link href="/">
            <BrandLogo />
          </Link>
          <Link
            href="/register"
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
          >
            Create account
          </Link>
        </div>

        <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Sign in to your personal SmartLife AI operating system.
        </p>

        {errorParam === "google_not_configured" && (
          <div className="mt-4 rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-300">
            Google Sign-In requires <code>GOOGLE_CLIENT_ID</code> and{" "}
            <code>GOOGLE_CLIENT_SECRET</code> in your server environment. Use
            email/password or the Demo Workspace below.
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register("email")}
                className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-400 mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-cyan-400 hover:text-cyan-300"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                {...register("password")}
                className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            {errors.password && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.password.message}
              </p>
            )}
          </div>

          <Button type="submit" loading={isSubmitting} className="w-full">
            Sign In
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            or continue with
          </span>
          <div className="h-px flex-1 bg-[var(--border-subtle)]" />
        </div>

        <div className="space-y-2.5">
          <a href="/api/auth/google" className="block">
            <Button type="button" variant="outline" className="w-full">
              Continue with Google
            </Button>
          </a>
          <Button
            type="button"
            variant="secondary"
            loading={demoLoading}
            onClick={handleDemoLogin}
            className="w-full"
          >
            <Sparkles className="w-4 h-4" />
            Launch Instant Demo Workspace
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-[var(--text-muted)]">
          Loading sign in...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
