"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Database, ShieldCheck } from "lucide-react";
import BrandPeak from "@/components/BrandPeak";
import { createClient } from "@/lib/supabase/client";
import { safeCallbackPath } from "@/lib/firplakIdentity";
import "./login.css";

const authErrorMessages: Record<string, { title: string; detail: string }> = {
  missing_code: {
    title: "No se completó el inicio de sesión",
    detail: "No se recibió el código de autenticación. Intente nuevamente.",
  },
  auth_callback: {
    title: "No se completó el inicio de sesión",
    detail: "No fue posible completar el inicio de sesión. Intente nuevamente.",
  },
  access_denied: {
    title: "Cuenta no autorizada",
    detail: "Acceso solo para cuentas de Microsoft de Firplak (@firplak.com y @firplak.co).",
  },
  not_configured: {
    title: "Inicio de sesión no disponible",
    detail: "El inicio de sesión no está configurado. Contacte al administrador.",
  },
};

function LoginCard({ configured }: { configured: boolean }) {
  const searchParams = useSearchParams();
  const supabase = useMemo(() => (configured ? createClient() : null), [configured]);
  const [isLoading, setIsLoading] = useState(false);
  const errorCode = searchParams.get("error") ?? "";
  const [errorMessage, setErrorMessage] = useState<{ title: string; detail: string } | null>(
    errorCode
      ? (authErrorMessages[errorCode] ?? {
          title: "Error de autenticación",
          detail: "Ocurrió un error de autenticación.",
        })
      : null,
  );

  useEffect(() => {
    if (!supabase || errorCode === "access_denied") return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) window.location.replace("/");
    });
  }, [supabase, errorCode]);

  // Si el usuario vuelve desde Microsoft con el botón «Atrás», el navegador puede
  // restaurar la página desde la caché (bfcache) con el estado «Conectando…».
  // Se restablece solo el estado visual del botón.
  useEffect(() => {
    const resetLoading = (event: PageTransitionEvent) => {
      if (event.persisted) setIsLoading(false);
    };
    window.addEventListener("pageshow", resetLoading);
    return () => window.removeEventListener("pageshow", resetLoading);
  }, []);

  const handleMicrosoftLogin = async () => {
    if (!supabase) return;
    setIsLoading(true);
    setErrorMessage(null);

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
      setErrorMessage({ title: "No se pudo conectar con Microsoft", detail: error.message });
      return;
    }

    if (data.url) {
      window.location.assign(data.url);
      return;
    }

    // Sin URL de redirección no hay a dónde ir: se libera el botón.
    setIsLoading(false);
    setErrorMessage({
      title: "No se pudo conectar con Microsoft",
      detail: "No fue posible iniciar la conexión con Microsoft. Intente nuevamente.",
    });
  };

  return (
    <main className="cs-login">
      <section className="cs-login-brand" aria-label="Firplak">
        <BrandPeak className="cs-login-peak" />
        <Image
          className="cs-login-brand-logo"
          src="/brand/firplak-wordmark-negativo.png"
          alt="Firplak"
          width={536}
          height={82}
          priority
        />
        <span className="cs-login-brand-mobile-app">Consulta SAP</span>

        <div className="cs-login-brand-body">
          <div className="cs-login-brand-kicker">
            <Database size={15} aria-hidden="true" /> PORTAL DE CONSULTA
          </div>
          <p className="cs-login-brand-title">
            Consulta SAP,
            <br />
            <em>información al instante.</em>
          </p>
          <p className="cs-login-brand-text">
            Consulta de clientes, pedidos, facturas, inventario y listas de precios de SAP Business One
            en un solo lugar.
          </p>
          <ul className="cs-login-points">
            <li>
              <CheckCircle2 size={16} aria-hidden="true" /> Información de SAP en tiempo real
            </li>
            <li>
              <CheckCircle2 size={16} aria-hidden="true" /> Acceso seguro con Microsoft 365
            </li>
          </ul>
        </div>

        <div className="cs-login-brand-footer">Firplak Colombia · Plataforma interna</div>
      </section>

      <section className="cs-login-form-panel">
        <div className="cs-login-form-wrap">
          <div className="cs-login-kicker">Bienvenido</div>
          <h1 className="cs-login-title">Ingresa a Consulta SAP</h1>
          <p className="cs-login-description">
            Usa tu cuenta corporativa de Microsoft 365 para entrar al portal de consulta.
          </p>

          {errorMessage ? (
            <div className="cs-login-alert cs-login-alert-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <div>
                <strong>{errorMessage.title}</strong>
                {errorMessage.detail}
              </div>
            </div>
          ) : null}

          {!configured ? (
            <div className="cs-login-alert cs-login-alert-warning" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <div>
                <strong>Inicio de sesión no disponible</strong>
                El inicio de sesión no está configurado. Contacte al administrador.
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleMicrosoftLogin}
              disabled={isLoading}
              aria-busy={isLoading}
              className="cs-ms-button"
            >
              {isLoading ? (
                <span className="cs-ms-spinner" aria-hidden="true" />
              ) : (
                <MicrosoftMark />
              )}
              <span aria-live="polite">
                {isLoading ? "Conectando con Microsoft…" : "Iniciar sesión con Microsoft"}
              </span>
            </button>
          )}

          <div className="cs-login-security">
            <ShieldCheck size={18} aria-hidden="true" />
            <span>
              Autenticación administrada por Microsoft Entra ID.
              <br />
              Acceso solo para cuentas de Firplak.
            </span>
          </div>

          <p className="cs-login-footer">
            © Firplak S.A. ·{" "}
            <span className="cs-login-nowrap">Acceso solo para cuentas @firplak.com y @firplak.co</span>
          </p>
        </div>
      </section>
    </main>
  );
}

function MicrosoftMark() {
  return (
    <svg className="cs-ms-logo" aria-hidden="true" width="20" height="20" viewBox="0 0 21 21">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

export default function LoginPage({ configured }: { configured: boolean }) {
  return (
    <Suspense
      fallback={
        <main className="cs-login">
          <div className="cs-login-loading" role="status">
            <span className="cs-ms-spinner" aria-hidden="true" />
            Cargando…
          </div>
        </main>
      }
    >
      <LoginCard configured={configured} />
    </Suspense>
  );
}
