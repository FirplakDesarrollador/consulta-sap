import { NextResponse } from "next/server";
import { getFirplakUser } from "@/lib/dal";

export const UNAUTHORIZED_MESSAGE =
  "No autorizado. Inicie sesión con una cuenta de Microsoft de Firplak.";

/** Respuesta 401 si no hay una sesión Microsoft de Firplak. `null` si la petición puede continuar. */
export async function requireFirplakApi(): Promise<NextResponse | null> {
  const user = await getFirplakUser();
  if (user) return null;
  return NextResponse.json(
    { success: false, error: UNAUTHORIZED_MESSAGE },
    { status: 401 },
  );
}
