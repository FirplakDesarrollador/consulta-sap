import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isFirplakMicrosoftUser, safeCallbackPath } from "@/lib/firplakIdentity";
import { UNAUTHORIZED_MESSAGE } from "@/lib/requireFirplakApi";
import { readSupabaseEnv } from "@/lib/supabase/env";

function isPublicPath(pathname: string): boolean {
  return pathname === "/login" || pathname.startsWith("/auth/");
}

function deny(request: NextRequest, hasSession: boolean) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { success: false, error: UNAUTHORIZED_MESSAGE },
      { status: 401 },
    );
  }
  const login = new URL("/login", request.nextUrl.origin);
  const callback = safeCallbackPath(`${pathname}${search}`);
  if (callback !== "/") login.searchParams.set("next", callback);
  if (hasSession) login.searchParams.set("error", "access_denied");
  return NextResponse.redirect(login);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let response = NextResponse.next({ request });

  const env = readSupabaseEnv();
  // Sin configuración el portal queda cerrado.
  if (!env) {
    if (isPublicPath(pathname)) return response;
    return deny(request, false);
  }

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    user = null;
  }
  const allowed = isFirplakMicrosoftUser(user);

  if (isPublicPath(pathname)) {
    if (allowed && pathname === "/login") {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return response;
  }

  if (allowed) return response;
  return deny(request, Boolean(user));
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
