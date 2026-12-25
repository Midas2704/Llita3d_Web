import { NextResponse } from "next/server";
import { guardarCarritoSchema } from "@/lib/validation";
import { obtenerCarritoGuardado, guardarCarrito } from "@/lib/carrito";
import { obtenerSesionCliente } from "@/lib/session";

// Carrito guardado en servidor por cliente logueado (sincronización entre
// dispositivos). El carrito de invitado se maneja solo en el navegador
// (localStorage, ver CartContext.tsx) y nunca pasa por acá.

export async function GET() {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const items = await obtenerCarritoGuardado();
  return NextResponse.json(items);
}

export async function PUT(request: Request) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = guardarCarritoSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const items = await guardarCarrito(resultado.data.items);
  return NextResponse.json(items);
}
