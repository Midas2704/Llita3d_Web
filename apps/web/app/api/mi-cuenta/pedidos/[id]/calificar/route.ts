import { NextResponse } from "next/server";
import { calificarPedidoSchema } from "@/lib/validation";
import { calificarPedido } from "@/lib/pedidos";
import { obtenerSesionCliente } from "@/lib/session";

type Params = { params: { id: string } };

export async function POST(request: Request, { params }: Params) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = calificarPedidoSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const pedido = await calificarPedido(params.id, resultado.data.estrellas, resultado.data.comentario);
    return NextResponse.json({ pedido });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos registrar tu calificación.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
