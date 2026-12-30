import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { createUserSession } from "@/lib/auth/session";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!code || !process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return NextResponse.redirect(
      new URL("/login?error=google_oauth_failed", appUrl)
    );
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(
        new URL("/login?error=google_oauth_failed", appUrl)
      );
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return NextResponse.redirect(
        new URL("/login?error=google_oauth_failed", appUrl)
      );
    }

    const userInfoRes = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }
    );
    const googleUser = (await userInfoRes.json()) as {
      id?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!googleUser.email || !googleUser.id) {
      return NextResponse.redirect(
        new URL("/login?error=google_oauth_failed", appUrl)
      );
    }

    const email = googleUser.email.toLowerCase();
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          googleId: googleUser.id,
          onboardingCompleted: false,
          profile: {
            create: {
              fullName: googleUser.name ?? email.split("@")[0],
              avatarUrl: googleUser.picture,
            },
          },
          preferences: {
            create: {
              theme: "dark",
              currency: "USD",
            },
          },
        },
      });
    } else if (!user.googleId) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { googleId: googleUser.id },
      });
    }

    await createUserSession(user.id);
    return NextResponse.redirect(
      new URL(user.onboardingCompleted ? "/dashboard" : "/onboarding", appUrl)
    );
  } catch (error) {
    console.error("Google callback error:", error);
    return NextResponse.redirect(
      new URL("/login?error=google_oauth_failed", appUrl)
    );
  }
}
