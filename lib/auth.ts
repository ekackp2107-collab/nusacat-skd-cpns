import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SEC,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "./jwt";

export { SESSION_COOKIE_NAME, signSessionToken, verifySessionToken, type SessionPayload };

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getCurrentUser() {
  const session = await getSessionFromCookies();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      targetInstansi: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!user || !user.isActive) return null;
  return user;
}

export async function requireApiUser() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Sesi tidak valid. Silakan masuk kembali." },
        { status: 401 }
      ),
    };
  }
  return { user, errorResponse: null };
}

export async function requireApiAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Autentikasi diperlukan." },
        { status: 401 }
      ),
    };
  }
  if (user.role !== "ADMIN") {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Akses ditolak: khusus role ADMIN." },
        { status: 403 }
      ),
    };
  }
  return { user, errorResponse: null };
}

// Sliding-window brute-force limiter for auth endpoints
const rateLimitBucket = new Map<string, { count: number; resetAt: number }>();

export function checkAuthRateLimit(
  key: string,
  maxRequests = 15,
  windowMs = 10 * 60 * 1000
): {
  allowed: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  const entry = rateLimitBucket.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitBucket.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
