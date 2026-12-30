import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isFirplakMicrosoftUser, safeCallbackPath } from "@/lib/firplakIdentity";
import { readSupabaseEnv } from "@/lib/supabase/env";

/** Retorno de Microsoft vía Supabase Auth, igual que `/auth/callback` de Indicadores. */
export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextPath = safeCallbackPath(requestUrl.searchParams.get("next"));

  const env = readSupabaseEnv();
  if (!env) {
    return NextResponse.redirect(new URL("/login?error=not_configured", request.url));
  }
  if (!code) {
    const providerError = requestUrl.searchParams.get("error");
    const target = providerError === "access_denied" ? "access_denied" : "missing_code";
    return NextResponse.redirect(new URL(`/login?error=${target}`, request.url));
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/login?error=auth_callback", request.url));
  }

  if (!isFirplakMicrosoftUser(data.user)) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=access_denied", request.url));
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}
