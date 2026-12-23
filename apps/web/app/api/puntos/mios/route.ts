import { NextResponse } from "next/server";
import { obtenerMisPuntos } from "@/lib/puntos";
import { obtenerSesionCliente } from "@/lib/session";

export async function GET() {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  const puntos = await obtenerMisPuntos();
  if (!puntos) {
    return NextResponse.json({ error: "No pudimos cargar tus puntos." }, { status: 502 });
  }
  return NextResponse.json(puntos);
}
