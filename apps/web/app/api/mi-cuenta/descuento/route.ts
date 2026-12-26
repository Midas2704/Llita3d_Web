import { NextResponse } from "next/server";
import { obtenerSesionCliente } from "@/lib/session";
import { buscarClientePorEmail } from "@/lib/clientes";

// Descuento de club/fidelización del cliente autenticado, usado por el
// carrito (componente cliente, sin acceso directo al backend) para mostrar
// una nota informativa; el descuento real se calcula de nuevo en el backend
// al confirmar la compra (ver POST /pedidos/compra-carrito).
export async function GET() {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ descuentoEfectivoPct: 0 });
  }
  const cliente = await buscarClientePorEmail(sesion.email);
  return NextResponse.json({
    descuentoEfectivoPct: cliente?.descuentoEfectivoPct ?? 0,
    tierNombre: cliente?.tier?.nombre ?? null,
  });
}
