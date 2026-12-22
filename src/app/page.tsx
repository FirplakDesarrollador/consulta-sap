import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PortalApp } from "@/components/PortalApp";
import { getFirplakUser } from "@/lib/dal";

async function AuthenticatedPortal() {
  const user = await getFirplakUser();
  if (!user) redirect("/login");
  return <PortalApp userName={user.name} userEmail={user.email} />;
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Cargando el portal…
        </main>
      }
    >
      <AuthenticatedPortal />
    </Suspense>
  );
}
