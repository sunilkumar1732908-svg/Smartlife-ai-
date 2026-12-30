import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";

async function DashboardShellLoader({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  const shellUser = {
    id: session.user.id,
    email: session.user.email,
    fullName: session.profile?.fullName ?? session.user.email.split("@")[0],
    avatarUrl: session.profile?.avatarUrl,
    currency: session.preferences?.currency ?? "USD",
    planTier: session.user.planTier,
    theme: session.preferences?.theme ?? "dark",
  };

  return <AppShell user={shellUser}>{children}</AppShell>;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-[var(--text-muted)]">
          Loading SmartLife OS...
        </div>
      }
    >
      <DashboardShellLoader>{children}</DashboardShellLoader>
    </Suspense>
  );
}
