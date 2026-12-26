import { NextResponse } from "next/server";
import { obtenerConfiguracionPuntosPublica } from "@/lib/puntos";

// Pública: /carrito la usa para calcular el descuento de un canje sin
// requerir sesión de staff.
export async function GET() {
  const config = await obtenerConfiguracionPuntosPublica();
  if (!config) {
    return NextResponse.json({ error: "No pudimos cargar la configuración." }, { status: 502 });
  }
  return NextResponse.json(config);
}
