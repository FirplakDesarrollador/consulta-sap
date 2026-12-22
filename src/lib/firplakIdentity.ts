/** Dominios corporativos aceptados. Coincidencia exacta, sin subdominios. */
export const FIRPLAK_EMAIL_DOMAINS = ["firplak.com", "firplak.co"] as const;

const IDENTITY_CLAIMS = ["email", "preferred_username", "upn", "unique_name"] as const;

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

export function identityEmails(claims: Record<string, unknown>): string[] {
  const found: string[] = [];
  for (const key of IDENTITY_CLAIMS) {
    const value = claims[key];
    if (typeof value === "string" && value.trim()) found.push(value.trim());
  }
  return found;
}

/** Correo o UPN de Firplak que se guarda en la sesión. */
export function pickFirplakEmail(claims: Record<string, unknown>): string | null {
  for (const value of identityEmails(claims)) {
    if (isFirplakEmail(value)) return value.toLowerCase();
  }
  return null;
}

function claimTenant(claims: Record<string, unknown>): string {
  return typeof claims.tid === "string" ? claims.tid.trim() : "";
}

function issuerMatchesTenant(claims: Record<string, unknown>, tenantId: string): boolean {
  if (typeof claims.iss !== "string" || !claims.iss) return true;
  const issuer = claims.iss.toLowerCase();
  const tenant = tenantId.toLowerCase();
  return issuer === `https://login.microsoftonline.com/${tenant}/v2.0`;
}

/**
 * Una cuenta entra solo si el `tid` del token es el tenant de Firplak
 * y el correo o UPN pertenece a firplak.com o firplak.co.
 */
export function isAllowedFirplakProfile(
  claims: Record<string, unknown> | null | undefined,
  tenantId: string,
): boolean {
  if (!claims || !tenantId) return false;
  if (claimTenant(claims).toLowerCase() !== tenantId.toLowerCase()) return false;
  if (!issuerMatchesTenant(claims, tenantId)) return false;
  return pickFirplakEmail(claims) !== null;
}

export function isFirplakSession(
  session: { user?: { email?: string | null; tid?: string | null } | null } | null | undefined,
  tenantId: string,
): boolean {
  if (!session?.user || !tenantId) return false;
  const tid = session.user.tid?.trim() ?? "";
  if (!tid || tid.toLowerCase() !== tenantId.toLowerCase()) return false;
  return isFirplakEmail(session.user.email);
}

/** Evita redirecciones abiertas: solo rutas internas. */
export function safeCallbackPath(value: string | null | undefined): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  if (value.startsWith("/login") || value.startsWith("/api/auth")) return "/";
  return value;
}
