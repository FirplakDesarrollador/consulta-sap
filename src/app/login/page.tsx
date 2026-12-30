import { isAuthConfigured } from "@/lib/supabase/env";
import LoginClient from "./LoginClient";

export default function LoginPage() {
  return <LoginClient configured={isAuthConfigured()} />;
}
