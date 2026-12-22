import { Suspense } from "react";
import { redirect } from "next/navigation";
import { loginWithMicrosoft } from "@/app/actions/session";
import { isAuthConfigured } from "@/lib/authEnv";
import { getFirplakUser } from "@/lib/dal";
import { safeCallbackPath } from "@/lib/firplakIdentity";

type LoginSearchParams = Promise<{
  error?: string | string[];
  callbackUrl?: string | string[];
}>;

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function errorMessage(code: string): string | null {
  if (!code) return null;
  if (code === "AccessDenied") {
    return "Acceso solo para cuentas de Firplak";
  }
  if (code === "Configuration") {
    return "El inicio de sesión no está disponible. Contacte al administrador.";
  }
  return "No se pudo iniciar sesión. Intente de nuevo.";
}

async function LoginCard({ searchParams }: { searchParams: LoginSearchParams }) {
  const user = await getFirplakUser();
  if (user) redirect("/");

  const params = await searchParams;
  const message = errorMessage(firstParam(params.error));
  const callbackUrl = safeCallbackPath(firstParam(params.callbackUrl));
  const configured = isAuthConfigured();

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
          Portal de consulta. Ingrese con su cuenta corporativa de Microsoft.
        </p>

        {message ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
          >
            {message}
          </div>
        ) : null}

        {!configured ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            El inicio de sesión no está configurado. Contacte al administrador.
          </p>
        ) : (
          <form action={loginWithMicrosoft}>
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800 transition"
            >
              <MicrosoftMark />
              Iniciar sesión con Microsoft
            </button>
          </form>
        )}

        <p className="mt-5 text-xs text-slate-500">
          Acceso solo para cuentas de Firplak (@firplak.com y @firplak.co).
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

export default function LoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Cargando…
        </main>
      }
    >
      <LoginCard searchParams={searchParams} />
    </Suspense>
  );
}
