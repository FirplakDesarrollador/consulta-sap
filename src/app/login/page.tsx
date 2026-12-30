import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import { isAuthConfigured } from "@/lib/supabase/env";
import LoginClient from "./LoginClient";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Iniciar sesión · Consulta SAP",
  description: "Portal de Consulta SAP de Firplak",
};

export default function LoginPage() {
  return (
    <div className={montserrat.variable} style={{ display: "contents" }}>
      <LoginClient configured={isAuthConfigured()} />
    </div>
  );
}
