import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE_NAME = "smartlife_session";

function getAuthSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    "smartlife-ai-fallback-dev-secret-do-not-use-in-prod";
  return new TextEncoder().encode(secret);
}

export async function signSessionJwt(payload: {
  sub: string;
  sid: string;
  tok: string;
}): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getAuthSecret());
}

export async function verifySessionJwt(token: string) {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    if (
      typeof payload.sub === "string" &&
      typeof payload.sid === "string" &&
      typeof payload.tok === "string"
    ) {
      return {
        userId: payload.sub,
        sessionId: payload.sid,
        token: payload.tok,
      };
    }
    return null;
  } catch {
    return null;
  }
}
