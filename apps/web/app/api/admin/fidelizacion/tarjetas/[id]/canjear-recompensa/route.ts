import { NextResponse } from "next/server";
import { canjearRecompensaFidelizacionSchema } from "@/lib/validation";
import { canjearRecompensa } from "@/lib/fidelizacion";
import { ApiError } from "@/lib/apiClient";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL"];

export async function POST(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = canjearRecompensaFidelizacionSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const tarjeta = await canjearRecompensa(params.id, resultado.data.numeroRecompensa);
    return NextResponse.json({ tarjeta });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "No pudimos canjear la recompensa." }, { status: 500 });
  }
}
