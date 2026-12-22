import { auth } from "@/auth";
import { readTenantId } from "@/lib/authEnv";
import { isFirplakSession } from "@/lib/firplakIdentity";

export type FirplakUser = {
  name: string;
  email: string;
};

/** Usuario de la sesión, o null si no es una cuenta de Firplak. */
export async function getFirplakUser(): Promise<FirplakUser | null> {
  try {
    const session = await auth();
    if (!isFirplakSession(session, readTenantId()) || !session?.user?.email) return null;
    const email = session.user.email ?? "";
    if (!email) return null;
    const name = session.user.name?.trim() || email;
    return { name, email };
  } catch {
    return null;
  }
}
