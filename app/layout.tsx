import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ToastProvider } from "@/components/providers/toast-provider";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://smartlife.ai";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SmartLife AI — Your Life. Organized. Optimized. Intelligent.",
    template: "%s | SmartLife AI",
  },
  description:
    "One intelligent platform to manage your finances, productivity, health, habits, calendar, goals, and everyday life with AI.",
  keywords: [
    "SmartLife AI",
    "AI personal assistant",
    "life management SaaS",
    "personal finance tracker",
    "habit tracker",
    "smart calendar",
    "task management",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    title: "SmartLife AI — Take Control of Your Life with AI",
    description:
      "Your Life. Organized. Optimized. Intelligent. Manage tasks, calendar, finances, health, habits, and goals in one unified AI operating system.",
    siteName: "SmartLife AI",
  },
  twitter: {
    card: "summary_large_image",
    title: "SmartLife AI — Your Life. Organized. Optimized. Intelligent.",
    description:
      "One intelligent platform to manage your finances, productivity, health, goals, and everyday life.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#080D1A",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} dark h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] ambient-bg selection:bg-indigo-500/30">
        <ThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
