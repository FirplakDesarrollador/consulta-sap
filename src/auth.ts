import NextAuth from "next-auth";
import type { OIDCConfig } from "next-auth/providers";
import {
  entraIssuer,
  readClientId,
  readClientSecret,
  readTenantId,
} from "@/lib/authEnv";
import {
  isAllowedFirplakProfile,
  pickFirplakEmail,
} from "@/lib/firplakIdentity";

/**
 * Proveedor OIDC propio, con emisor de un solo tenant.
 * No se usa el proveedor integrado de Microsoft Entra ID: si falta el emisor,
 * ese proveedor cae a `common`, y su expresión de tenant no reconoce un GUID.
 * El id no es `microsoft-entra-id` para no entrar en ese reproceso del callback.
 */
function firplakMicrosoft(): OIDCConfig<Record<string, unknown>> {
  const issuer = entraIssuer();
  return {
    id: "microsoft",
    name: "Microsoft",
    type: "oidc",
    // Un emisor inválido deja el inicio de sesión cerrado si falta el tenant.
    issuer: issuer || "https://login.microsoftonline.com/unconfigured-tenant/v2.0",
    clientId: readClientId() || "unconfigured",
    clientSecret: readClientSecret() || "unconfigured",
    authorization: {
      params: {
        scope: "openid profile email",
        prompt: "select_account",
      },
    },
    profile(profile) {
      const email = pickFirplakEmail(profile);
      const name = typeof profile.name === "string" ? profile.name : email;
      return {
        id: typeof profile.sub === "string" ? profile.sub : "",
        name,
        email,
        image: null,
      };
    },
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [firplakMicrosoft()],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "microsoft" || !profile) return false;
      return isAllowedFirplakProfile(profile as Record<string, unknown>, readTenantId());
    },
    async jwt({ token, profile }) {
      if (profile) {
        const claims = profile as Record<string, unknown>;
        token.tid = typeof claims.tid === "string" ? claims.tid : undefined;
        token.email = pickFirplakEmail(claims);
        if (typeof claims.name === "string" && claims.name.trim()) {
          token.name = claims.name.trim();
        }
        delete token.picture;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        if (typeof token.email === "string") session.user.email = token.email;
        session.user.tid = typeof token.tid === "string" ? token.tid : undefined;
        session.user.name = typeof token.name === "string" ? token.name : session.user.name;
      }
      return session;
    },
  },
});
