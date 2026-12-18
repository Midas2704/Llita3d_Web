import { NextResponse } from "next/server";
import { crearOrdenTallerSchema } from "@/lib/validation";
import { crearOrdenTaller } from "@/lib/taller";
import { obtenerPedido } from "@/lib/pedidos";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "PRODUCCION"];

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = crearOrdenTallerSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const pedidoId = resultado.data.pedidoId || undefined;
  const pedido = pedidoId ? await obtenerPedido(pedidoId) : undefined;

  const orden = await crearOrdenTaller({
    pedidoId: pedido?.id ?? null,
    pedidoReferencia: pedido?.referencia ?? null,
    productoNombre: resultado.data.productoNombre,
    cantidad: resultado.data.cantidad,
    fechaEntregaEstimada: resultado.data.fechaEntregaEstimada || null,
    tiempoEstimadoHoras: resultado.data.tiempoEstimadoHoras,
  });
  return NextResponse.json({ orden });
}
