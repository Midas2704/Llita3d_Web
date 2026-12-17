import { NextResponse } from "next/server";
import { actualizarEstadoPedidoSchema } from "@/lib/validation";
import { actualizarEstadoPedido } from "@/lib/pedidos";
import { crearOrdenTallerDesdePedidoSiNoExiste } from "@/lib/taller";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = actualizarEstadoPedidoSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const pedido = await actualizarEstadoPedido(
    params.id,
    resultado.data.estado,
    resultado.data.nota,
    resultado.data.total,
  );
  if (!pedido) {
    return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
  }

  // E04: integración básica con Taller — al pasar a EN_PRODUCCION se crea la
  // orden de taller correspondiente si todavía no existe.
  if (pedido.estado === "EN_PRODUCCION") {
    await crearOrdenTallerDesdePedidoSiNoExiste(pedido);
  }

  return NextResponse.json({ pedido });
}
