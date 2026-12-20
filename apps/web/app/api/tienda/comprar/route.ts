import { NextResponse } from "next/server";
import { comprarTiendaSchema } from "@/lib/validation";
import { obtenerProductoTienda, descontarStockTienda } from "@/lib/tienda";
import { comprarDirecto } from "@/lib/pedidos";
import { obtenerSesionCliente } from "@/lib/session";

export async function POST(request: Request) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "Debes iniciar sesión para comprar." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = comprarTiendaSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const producto = await obtenerProductoTienda(resultado.data.productoId);
  if (!producto) {
    return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
  }
  if (producto.estado !== "DISPONIBLE" || !producto.visible || producto.stock < resultado.data.cantidad) {
    return NextResponse.json({ error: "Este producto ya no tiene stock disponible." }, { status: 409 });
  }

  try {
    const pedido = await comprarDirecto({
      productoSlug: producto.id,
      productoNombre: producto.nombre,
      cantidad: resultado.data.cantidad,
      precioUnitario: producto.precio,
    });
    await descontarStockTienda(producto.id, resultado.data.cantidad);
    return NextResponse.json({ pedido });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos procesar la compra.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
