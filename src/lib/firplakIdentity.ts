/** Dominios corporativos aceptados. Coincidencia exacta, sin subdominios. */
export const FIRPLAK_EMAIL_DOMAINS = ["firplak.com", "firplak.co"] as const;

export function emailDomain(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  // Las cuentas invitadas usan un UPN `#EXT#` y no son buzones de Firplak.
  if (!normalized || normalized.includes("#ext#")) return null;
  const at = normalized.lastIndexOf("@");
  if (at <= 0 || at === normalized.length - 1) return null;
  const domain = normalized.slice(at + 1);
  if (!/^[a-z0-9.-]+$/.test(domain) || domain.startsWith(".") || domain.endsWith(".")) {
    return null;
  }
  return domain;
}

export function isFirplakEmail(value: unknown): boolean {
  const domain = emailDomain(value);
  return domain === "firplak.com" || domain === "firplak.co";
}

type SessionUserLike = {
  email?: string | null;
  app_metadata?: { provider?: string | null; providers?: unknown } | null;
  identities?: { provider?: string | null }[] | null;
} | null | undefined;

/**
 * La sesión entra solo si viene de Microsoft (proveedor `azure` de Supabase Auth,
 * el mismo que usa Indicadores) y el correo es de firplak.com o firplak.co.
 * Las cuentas creadas con correo y contraseña en ese Supabase no entran.
 */
export function isFirplakMicrosoftUser(user: SessionUserLike): boolean {
  if (!user) return false;
  const providers = new Set<string>();
  const meta = user.app_metadata;
  if (typeof meta?.provider === "string") providers.add(meta.provider);
  if (Array.isArray(meta?.providers)) {
    for (const p of meta.providers) if (typeof p === "string") providers.add(p);
  }
  if (Array.isArray(user.identities)) {
    for (const identity of user.identities) {
      if (typeof identity?.provider === "string") providers.add(identity.provider);
    }
  }
  if (!providers.has("azure")) return false;
  return isFirplakEmail(user.email);
}

/** Evita redirecciones abiertas: solo rutas internas. */
export function safeCallbackPath(value: string | null | undefined): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  if (value.startsWith("/login") || value.startsWith("/auth")) return "/";
  return value;
}
