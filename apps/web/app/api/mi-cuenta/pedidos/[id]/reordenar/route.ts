import { NextResponse } from "next/server";
import { reordenarPedido } from "@/lib/pedidos";
import { obtenerSesionCliente } from "@/lib/session";

type Params = { params: { id: string } };

export async function POST(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  try {
    const resultado = await reordenarPedido(params.id);
    return NextResponse.json(resultado);
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos crear la nueva solicitud.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
