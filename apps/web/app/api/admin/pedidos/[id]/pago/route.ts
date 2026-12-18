import { NextResponse } from "next/server";
import { confirmarPagoSchema } from "@/lib/validation";
import { confirmarPago } from "@/lib/pedidos";
import { obtenerSesionStaff } from "@/lib/session";

// Confirmación manual de pago recibido (E05). Rol permitido: SUPERADMIN y
// COMERCIAL, igual que el resto de /admin/pedidos (el backend también
// permite ATENCION_CLIENTE/FINANZAS, ver apps/api/app/api/v1/pedidos.py,
// pero este panel no expone todavía esa pantalla a esos roles).
const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL"];

type Params = { params: { id: string } };

export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const resultado = confirmarPagoSchema.safeParse(body ?? {});
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const pedido = await confirmarPago(params.id, resultado.data.nota);
    if (!pedido) {
      return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
    }
    return NextResponse.json({ pedido });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos confirmar el pago.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
