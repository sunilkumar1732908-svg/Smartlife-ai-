"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: "error", title: data.error ?? "Request failed" });
        return;
      }
      toast({ type: "info", title: "Reset request processed", description: data.message });
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-3xl p-7 sm:p-8 border border-[var(--border-strong)]">
        <BrandLogo className="mb-6" />
        <h1 className="text-2xl font-bold">Reset your password</h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Enter your email to generate a secure password reset token.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <Button type="submit" loading={loading} className="w-full">
            Generate Reset Link
          </Button>
        </form>

        {devResetUrl && (
          <div className="mt-4 rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-3 text-xs">
            <p className="font-semibold text-cyan-300 mb-1">
              Development Reset Link:
            </p>
            <Link
              href={devResetUrl.replace(/^https?:\/\/[^/]+/, "")}
              className="underline break-all text-cyan-200"
            >
              {devResetUrl}
            </Link>
          </div>
        )}

        <Link
          href="/login"
          className="mt-6 inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
        </Link>
      </div>
    </div>
  );
}
