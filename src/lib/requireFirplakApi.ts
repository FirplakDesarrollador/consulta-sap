import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { readTenantId } from "@/lib/authEnv";
import { isFirplakSession } from "@/lib/firplakIdentity";

export const UNAUTHORIZED_MESSAGE =
  "No autorizado. Inicie sesión con una cuenta de Firplak.";

/** Respuesta 401 si no hay una sesión de Firplak. `null` si la petición puede continuar. */
export async function requireFirplakApi(): Promise<NextResponse | null> {
  try {
    const session = await auth();
    if (isFirplakSession(session, readTenantId())) return null;
  } catch {
    // Sin secreto o con una cookie inválida se niega el acceso.
  }
  return NextResponse.json(
    { success: false, error: UNAUTHORIZED_MESSAGE },
    { status: 401 },
  );
}
