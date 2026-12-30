import { createClient } from "@/lib/supabase/server";
import { isFirplakMicrosoftUser } from "@/lib/firplakIdentity";

export type FirplakUser = {
  name: string;
  email: string;
};

/** Usuario de la sesión de Supabase, o null si no es una cuenta Microsoft de Firplak. */
export async function getFirplakUser(): Promise<FirplakUser | null> {
  try {
    const supabase = await createClient();
    if (!supabase) return null;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !isFirplakMicrosoftUser(user) || !user.email) return null;
    const email = user.email.toLowerCase();
    const meta = (user.user_metadata ?? {}) as { full_name?: unknown; name?: unknown };
    const rawName =
      (typeof meta.full_name === "string" && meta.full_name.trim()) ||
      (typeof meta.name === "string" && meta.name.trim()) ||
      "";
    return { name: rawName || email, email };
  } catch {
    return null;
  }
}
