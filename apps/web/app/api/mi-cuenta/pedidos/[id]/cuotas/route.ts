import { NextResponse } from "next/server";
import { crearPlanCuotasSchema } from "@/lib/validation";
import { crearPlanCuotas, obtenerElegibilidadCuotas } from "@/lib/pedidos";
import { obtenerSesionCliente } from "@/lib/session";

type Params = { params: { id: string } };

export async function GET(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const elegibilidad = await obtenerElegibilidadCuotas(params.id);
  if (!elegibilidad) {
    return NextResponse.json({ error: "No pudimos revisar el pago en cuotas." }, { status: 404 });
  }
  return NextResponse.json(elegibilidad);
}

export async function POST(request: Request, { params }: Params) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = crearPlanCuotasSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const pedido = await crearPlanCuotas(params.id, resultado.data.numeroCuotas);
    return NextResponse.json({ pedido });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos crear el plan de cuotas.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
