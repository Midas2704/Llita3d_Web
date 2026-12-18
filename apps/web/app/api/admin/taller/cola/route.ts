import { NextResponse } from "next/server";
import { moverOrdenEnColaSchema } from "@/lib/validation";
import { moverOrdenEnCola } from "@/lib/taller";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "PRODUCCION"];

// Reordenar manualmente la cola de una impresora (/admin/taller/cola).
export async function PATCH(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = moverOrdenEnColaSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const cola = await moverOrdenEnCola(resultado.data.impresora, resultado.data.id, resultado.data.direccion);
  if (!cola) {
    return NextResponse.json({ error: "Orden no encontrada en esa impresora." }, { status: 404 });
  }
  return NextResponse.json({ cola });
}
