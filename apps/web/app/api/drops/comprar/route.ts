import { NextResponse } from "next/server";
import { comprarDropSchema } from "@/lib/validation";
import { comprarDropActivo } from "@/lib/drops";
import { obtenerSesionCliente } from "@/lib/session";

export async function POST(request: Request) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "Debes iniciar sesión para comprar." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = comprarDropSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const pedido = await comprarDropActivo(resultado.data.cantidad);
    return NextResponse.json({ pedido });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos procesar la compra.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
