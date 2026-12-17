import { NextResponse } from "next/server";
import { actualizarEnvioSchema } from "@/lib/validation";
import { obtenerPedido } from "@/lib/pedidos";
import { actualizarEnvioDePedido } from "@/lib/logistica";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { pedidoId: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "LOGISTICA"];

export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const pedido = await obtenerPedido(params.pedidoId);
  if (!pedido) {
    return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = actualizarEnvioSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const envio = await actualizarEnvioDePedido(pedido, {
    transportista: resultado.data.transportista === "" ? null : resultado.data.transportista,
    tracking: resultado.data.tracking === "" ? null : resultado.data.tracking,
    estado: resultado.data.estado,
    nota: resultado.data.nota,
  });
  return NextResponse.json({ envio });
}
