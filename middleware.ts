import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./lib/jwt";

const USER_PROTECTED_PREFIXES = [
  "/dashboard",
  "/latihan",
  "/bookmark",
  "/tryout",
  "/ujian",
  "/hasil",
  "/duet",
  "/riwayat",
  "/profil",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // Admin API RBAC
  if (pathname.startsWith("/api/admin")) {
    if (!session) {
      return NextResponse.json(
        { error: "Autentikasi diperlukan" },
        { status: 401 }
      );
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Akses ditolak: khusus role ADMIN" },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  // Admin pages RBAC
  if (pathname.startsWith("/admin")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard?forbidden=1", request.url));
    }
    return NextResponse.next();
  }

  // User protected pages
  const isUserRoute = USER_PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isUserRoute && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/latihan/:path*",
    "/bookmark/:path*",
    "/tryout/:path*",
    "/ujian/:path*",
    "/hasil/:path*",
    "/duet/:path*",
    "/riwayat/:path*",
    "/profil/:path*",
    "/admin/:path*",
    "/api/admin/:path*",
  ],
};
