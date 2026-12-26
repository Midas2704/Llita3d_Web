import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { crearTierSchema } from "@/lib/validation";
import { crearTier, listarTiersAdmin } from "@/lib/clientes";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_LECTURA = ["SUPERADMIN", "CRM"];
const ROLES_PERMITIDOS = ["SUPERADMIN"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_LECTURA.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }
  const tiers = await listarTiersAdmin();
  return NextResponse.json({ tiers });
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

  const resultado = crearTierSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const tier = await crearTier({ ...resultado.data, descripcion: resultado.data.descripcion ?? "" });
    return NextResponse.json({ tier }, { status: 201 });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
