import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { readTenantId } from "@/lib/authEnv";
import { isFirplakSession, safeCallbackPath } from "@/lib/firplakIdentity";
import { UNAUTHORIZED_MESSAGE } from "@/lib/requireFirplakApi";

function isPublicPath(pathname: string): boolean {
  return pathname === "/login" || pathname.startsWith("/api/auth/");
}

export const proxy = auth((request) => {
  const { pathname, search } = request.nextUrl;
  if (isPublicPath(pathname)) return NextResponse.next();

  let allowed = false;
  try {
    allowed = isFirplakSession(request.auth, readTenantId());
  } catch {
    allowed = false;
  }
  if (allowed) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { success: false, error: UNAUTHORIZED_MESSAGE },
      { status: 401 },
    );
  }

  const login = new URL("/login", request.nextUrl.origin);
  const callback = safeCallbackPath(`${pathname}${search}`);
  if (callback !== "/") login.searchParams.set("callbackUrl", callback);
  if (request.auth) login.searchParams.set("error", "AccessDenied");
  return NextResponse.redirect(login);
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
