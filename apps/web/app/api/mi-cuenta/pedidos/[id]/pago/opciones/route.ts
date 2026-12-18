import { NextResponse } from "next/server";
import { obtenerOpcionesPago } from "@/lib/pedidos";
import { obtenerSesionCliente } from "@/lib/session";

type Params = { params: { id: string } };

export async function GET(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const opciones = await obtenerOpcionesPago(params.id);
  if (!opciones) {
    return NextResponse.json({ error: "No pudimos calcular las opciones de pago." }, { status: 404 });
  }
  return NextResponse.json(opciones);
}
