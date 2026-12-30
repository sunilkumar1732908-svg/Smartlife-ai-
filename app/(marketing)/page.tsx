import React from "react";
import { LandingPageClient } from "@/components/marketing/landing-page";

export default function MarketingHomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "SmartLife AI",
    applicationCategory: "ProductivityApplication",
    operatingSystem: "Web",
    description:
      "AI-powered personal life management platform for tasks, calendar, personal finances, health, habits, and goals.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPageClient />
    </>
  );
}
