"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { safeCallbackPath } from "@/lib/firplakIdentity";

const authErrorMessages: Record<string, string> = {
  missing_code: "No se recibió el código de autenticación. Intente nuevamente.",
  auth_callback: "No fue posible completar el inicio de sesión. Intente nuevamente.",
  access_denied: "Acceso solo para cuentas de Microsoft de Firplak.",
  not_configured: "El inicio de sesión no está configurado. Contacte al administrador.",
};

function LoginCard({ configured }: { configured: boolean }) {
  const searchParams = useSearchParams();
  const supabase = useMemo(() => (configured ? createClient() : null), [configured]);
  const [isLoading, setIsLoading] = useState(false);
  const errorCode = searchParams.get("error") ?? "";
  const [errorMessage, setErrorMessage] = useState(
    errorCode ? (authErrorMessages[errorCode] ?? "Ocurrió un error de autenticación.") : "",
  );

  useEffect(() => {
    if (!supabase || errorCode === "access_denied") return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) window.location.replace("/");
    });
  }, [supabase, errorCode]);

  const handleMicrosoftLogin = async () => {
    if (!supabase) return;
    setIsLoading(true);
    setErrorMessage("");

    const next = safeCallbackPath(searchParams.get("next"));
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "azure",
      options: {
        redirectTo,
        scopes: "email",
      },
    });

    if (error) {
      setIsLoading(false);
      setErrorMessage(error.message);
      return;
    }

    if (data.url) window.location.assign(data.url);
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <section className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-600 text-white flex items-center justify-center font-extrabold shadow-md shadow-blue-500/20">
            FP
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700">Firplak S.A.</p>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Consulta SAP</h1>
          </div>
        </div>

        <p className="text-sm text-slate-600 mb-6">
          Portal de consulta. Ingrese con su cuenta corporativa de Microsoft 365.
        </p>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
          >
            {errorMessage}
          </div>
        ) : null}

        {!configured ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            El inicio de sesión no está configurado. Contacte al administrador.
          </p>
        ) : (
          <button
            type="button"
            onClick={handleMicrosoftLogin}
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800 transition disabled:opacity-60"
          >
            <MicrosoftMark />
            {isLoading ? "Conectando con Microsoft…" : "Iniciar sesión con Microsoft"}
          </button>
        )}

        <p className="mt-5 text-xs text-slate-500">
          Autenticación administrada por Microsoft Entra ID. Acceso solo para cuentas de Firplak
          (@firplak.com y @firplak.co).
        </p>
      </section>
    </main>
  );
}

function MicrosoftMark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18">
      <rect x="1" y="1" width="7.5" height="7.5" fill="#f25022" />
      <rect x="9.5" y="1" width="7.5" height="7.5" fill="#7fba00" />
      <rect x="1" y="9.5" width="7.5" height="7.5" fill="#00a4ef" />
      <rect x="9.5" y="9.5" width="7.5" height="7.5" fill="#ffb900" />
    </svg>
  );
}

export default function LoginPage({ configured }: { configured: boolean }) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Cargando…
        </main>
      }
    >
      <LoginCard configured={configured} />
    </Suspense>
  );
}
