const BLOCKED_TENANTS = new Set(["common", "organizations", "consumers"]);

function firstEnv(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  return "";
}

/** Tenant de Entra ID. Nunca cae a `common`, `organizations` ni `consumers`. */
export function readTenantId(): string {
  const tenant = firstEnv(
    "AUTH_MICROSOFT_ENTRA_ID_TENANT_ID",
    "MS_TENANT_ID",
    "NEXT_PUBLIC_MS_TENANT_ID",
  );
  if (!tenant || BLOCKED_TENANTS.has(tenant.toLowerCase())) return "";
  if (!/^[0-9a-zA-Z.-]+$/.test(tenant)) return "";
  return tenant;
}

export function readClientId(): string {
  return firstEnv(
    "AUTH_MICROSOFT_ENTRA_ID_ID",
    "MS_CLIENT_ID",
    "NEXT_PUBLIC_MS_CLIENT_ID",
  );
}

export function readClientSecret(): string {
  return firstEnv("AUTH_MICROSOFT_ENTRA_ID_SECRET", "MS_CLIENT_SECRET");
}

/** Emisor de un solo tenant. Vacío si falta configuración: el inicio de sesión queda cerrado. */
export function entraIssuer(): string {
  const tenant = readTenantId();
  if (!tenant) return "";
  return `https://login.microsoftonline.com/${tenant}/v2.0`;
}

export function isAuthConfigured(): boolean {
  return Boolean(
    process.env.AUTH_SECRET?.trim() &&
      readClientId() &&
      readClientSecret() &&
      entraIssuer(),
  );
}
