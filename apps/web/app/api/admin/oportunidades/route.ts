import { NextResponse } from "next/server";
import { crearOportunidadSchema } from "@/lib/validation";
import { crearOportunidad } from "@/lib/oportunidades";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "CRM"];

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = crearOportunidadSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const oportunidad = await crearOportunidad({
    titulo: resultado.data.titulo,
    clienteNombre: resultado.data.clienteNombre,
    clienteEmail: resultado.data.clienteEmail,
    clienteTelefono: resultado.data.clienteTelefono,
    valorEstimado: resultado.data.valorEstimado,
  });
  return NextResponse.json({ oportunidad });
}
