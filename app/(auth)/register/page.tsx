"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { User, Mail, Lock, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";
import { registerSchema } from "@/lib/validations/schemas";

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterForm) => {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({
        type: "error",
        title: "Registration failed",
        description: data.error ?? "Please check your details.",
      });
      return;
    }

    toast({
      type: "success",
      title: "Account created",
      description: "Let’s personalize your SmartLife AI workspace.",
    });
    router.push("/onboarding");
    router.refresh();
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
            href="/login"
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
          >
            Sign in
          </Link>
        </div>

        <h1 className="text-2xl font-bold tracking-tight">
          Create your SmartLife AI account
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Start free — organize your finances, habits, tasks, and health in one
          place.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="fullName"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
              <input
                id="fullName"
                type="text"
                placeholder="Jordan Taylor"
                {...register("fullName")}
                className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            {errors.fullName && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.fullName.message}
              </p>
            )}
          </div>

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
                placeholder="you@example.com"
                {...register("email")}
                className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Password (min. 8 characters)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
              <input
                id="password"
                type="password"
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
            Create Free Account
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <div className="mt-4">
          <a href="/api/auth/google" className="block">
            <Button type="button" variant="outline" className="w-full">
              Sign up with Google
            </Button>
          </a>
        </div>
      </motion.div>
    </div>
  );
}
