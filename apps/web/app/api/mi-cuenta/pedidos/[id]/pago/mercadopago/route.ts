import { NextResponse } from "next/server";
import { iniciarPagoMercadoPago } from "@/lib/pedidos";
import { obtenerSesionCliente } from "@/lib/session";

type Params = { params: { id: string } };

export async function POST(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  try {
    const initPoint = await iniciarPagoMercadoPago(params.id);
    return NextResponse.json({ initPoint });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos iniciar el pago con Mercado Pago.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
