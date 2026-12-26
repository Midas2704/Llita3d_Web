import { NextResponse } from "next/server";
import { guardarPushSubscription, eliminarPushSubscription } from "@/lib/push";
import { obtenerSesionCliente } from "@/lib/session";

export async function POST(request: Request) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }
  const suscripcion = await request.json();
  try {
    await guardarPushSubscription(suscripcion);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos activar las notificaciones.";
    return NextResponse.json({ error: mensaje }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }
  const { endpoint } = await request.json();
  try {
    await eliminarPushSubscription(endpoint);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos desactivar las notificaciones.";
    return NextResponse.json({ error: mensaje }, { status: 400 });
  }
}
