import { cookies, headers } from "next/headers";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/database/prisma";
import {
  SESSION_COOKIE_NAME,
  signSessionJwt,
  verifySessionJwt,
} from "@/lib/auth/jwt";

export { SESSION_COOKIE_NAME, verifySessionJwt };

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createUserSession(userId: string) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30); // 30 days
  const reqHeaders = await headers();
  const userAgent = reqHeaders.get("user-agent") ?? "Unknown device";
  const forwardedFor = reqHeaders.get("x-forwarded-for");
  const ipAddress = forwardedFor?.split(",")[0]?.trim() ?? "127.0.0.1";

  const session = await prisma.session.create({
    data: {
      userId,
      token: rawToken,
      userAgent: userAgent.slice(0, 240),
      ipAddress: ipAddress.slice(0, 64),
      expiresAt,
    },
  });

  const jwt = await signSessionJwt({
    sub: userId,
    sid: session.id,
    tok: rawToken,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false,
    path: "/",
    expires: expiresAt,
  });

  return session;
}

export async function destroyCurrentSession() {
  const cookieStore = await cookies();
  const jwt = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (jwt) {
    const decoded = await verifySessionJwt(jwt);
    if (decoded?.sessionId) {
      await prisma.session
        .delete({ where: { id: decoded.sessionId } })
        .catch(() => null);
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentSession() {
  const cookieStore = await cookies();
  const jwt = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!jwt) return null;

  const decoded = await verifySessionJwt(jwt);
  if (!decoded) return null;

  const session = await prisma.session.findUnique({
    where: { id: decoded.sessionId },
    include: {
      user: {
        include: {
          profile: true,
          preferences: true,
        },
      },
    },
  });

  if (
    !session ||
    session.token !== decoded.token ||
    session.expiresAt < new Date()
  ) {
    return null;
  }

  // Update lastSeen if older than 5 minutes
  if (Date.now() - session.lastSeen.getTime() > 5 * 60 * 1000) {
    await prisma.session
      .update({
        where: { id: session.id },
        data: { lastSeen: new Date() },
      })
      .catch(() => null);
  }

  return {
    sessionId: session.id,
    user: session.user,
    profile: session.user.profile,
    preferences: session.user.preferences,
  };
}

export async function requireApiUser() {
  const current = await getCurrentSession();
  if (!current) return null;
  return current;
}
