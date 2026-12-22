import { NextResponse } from "next/server";
import { agendarRetiroSchema } from "@/lib/validation";
import { agendarRetiroPedido } from "@/lib/pedidos";
import { obtenerSesionCliente } from "@/lib/session";
import { ApiError } from "@/lib/apiClient";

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

  const resultado = agendarRetiroSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const pedido = await agendarRetiroPedido(params.id, {
      fechaRetiro: resultado.data.fechaRetiro,
      horaRetiro: resultado.data.horaRetiro,
      notasCliente: resultado.data.notasCliente,
    });
    return NextResponse.json({ pedido });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 409;
    const mensaje = error instanceof Error ? error.message : "No pudimos agendar el retiro.";
    return NextResponse.json({ error: mensaje }, { status });
  }
}
