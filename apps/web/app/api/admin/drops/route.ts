import { NextResponse } from "next/server";
import { crearDropSchema } from "@/lib/validation";
import { crearDrop, listarDropsAdmin } from "@/lib/drops";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }
  const drops = await listarDropsAdmin();
  return NextResponse.json({ drops });
}

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = crearDropSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const drop = await crearDrop(resultado.data);
  return NextResponse.json({ drop });
}
