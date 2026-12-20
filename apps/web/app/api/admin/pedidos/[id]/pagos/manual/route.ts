import { NextResponse } from "next/server";
import { METODOS_PAGO } from "@/lib/estados";
import { registrarPagoManual } from "@/lib/pedidos";
import { obtenerSesionStaff } from "@/lib/session";

// Jefa registra un pago recibido fuera de la plataforma (WhatsApp,
// transferencia directa). Mismos roles que confirmar-pago.
const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL"];

type Params = { params: { id: string } };

export async function POST(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  const comprobante = formData?.get("comprobante");
  const montoRaw = formData?.get("monto");
  const monto = typeof montoRaw === "string" ? Number(montoRaw) : NaN;
  if (!formData || !(comprobante instanceof File) || comprobante.size === 0) {
    return NextResponse.json({ error: "Adjunta el comprobante del pago." }, { status: 422 });
  }
  if (!Number.isFinite(monto) || monto <= 0) {
    return NextResponse.json({ error: "Ingresa un monto válido." }, { status: 422 });
  }
  const metodoRaw = formData.get("metodo");
  const metodo =
    typeof metodoRaw === "string" && (METODOS_PAGO as readonly string[]).includes(metodoRaw)
      ? (metodoRaw as (typeof METODOS_PAGO)[number])
      : undefined;
  const nota = formData.get("nota");

  try {
    const pedido = await registrarPagoManual(params.id, {
      monto,
      comprobante,
      metodo,
      nota: typeof nota === "string" && nota ? nota : undefined,
    });
    if (!pedido) {
      return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
    }
    return NextResponse.json({ pedido });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos registrar el pago.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
