"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";

function ResetPasswordInner() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: "error", title: data.error ?? "Reset failed" });
        return;
      }
      toast({ type: "success", title: "Password updated! Please sign in." });
      router.push("/login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-3xl p-7 sm:p-8 border border-[var(--border-strong)]">
        <BrandLogo className="mb-6" />
        <h1 className="text-2xl font-bold">Set a new password</h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Choose a strong password of at least 8 characters.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="relative">
            <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password"
              className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <Button type="submit" loading={loading} className="w-full">
            Update Password
          </Button>
        </form>
        <Link
          href="/login"
          className="mt-5 block text-center text-xs text-indigo-400"
        >
          Return to login
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-[var(--text-muted)]">
          Loading...
        </div>
      }
    >
      <ResetPasswordInner />
    </Suspense>
  );
}
