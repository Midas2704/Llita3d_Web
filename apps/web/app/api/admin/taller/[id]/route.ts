import { NextResponse } from "next/server";
import { actualizarOrdenTallerSchema } from "@/lib/validation";
import { actualizarOrdenTaller } from "@/lib/taller";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "PRODUCCION"];

export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = actualizarOrdenTallerSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const orden = await actualizarOrdenTaller(params.id, {
    estado: resultado.data.estado,
    impresora: resultado.data.impresora,
    materialUsado: resultado.data.materialUsado || undefined,
    gramosUsados: resultado.data.gramosUsados,
    fechaEntregaEstimada: resultado.data.fechaEntregaEstimada || undefined,
    tiempoEstimadoHoras: resultado.data.tiempoEstimadoHoras,
    nota: resultado.data.nota,
  });
  if (!orden) {
    return NextResponse.json({ error: "Orden no encontrada." }, { status: 404 });
  }
  return NextResponse.json({ orden });
}
