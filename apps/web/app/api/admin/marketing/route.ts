import { NextResponse } from "next/server";
import { crearCampanaSchema } from "@/lib/validation";
import { crearCampana } from "@/lib/marketing";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "MARKETING"];

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = crearCampanaSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const campana = await crearCampana({
    nombre: resultado.data.nombre,
    canal: resultado.data.canal,
    fechaInicio: new Date(resultado.data.fechaInicio).toISOString(),
    fechaFin: resultado.data.fechaFin ? new Date(resultado.data.fechaFin).toISOString() : null,
    notas: resultado.data.notas,
  });
  return NextResponse.json({ campana });
}
