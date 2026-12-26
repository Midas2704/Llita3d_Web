import { NextResponse } from "next/server";
import { comprarCarritoSchema } from "@/lib/validation";
import { obtenerProductoTienda, descontarStockTienda } from "@/lib/tienda";
import { comprarCarrito } from "@/lib/pedidos";
import { obtenerSesionCliente } from "@/lib/session";

// Checkout del carrito (/carrito): mismo patrón que /api/tienda/comprar, pero
// valida y descuenta stock de varios productos y crea un solo Pedido con
// todos los ítems (ver POST /pedidos/compra-carrito en apps/api).
export async function POST(request: Request) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "Debes iniciar sesión para comprar." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = comprarCarritoSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const productos = await Promise.all(
    resultado.data.items.map((item) => obtenerProductoTienda(item.productoId)),
  );

  for (let i = 0; i < resultado.data.items.length; i++) {
    const producto = productos[i];
    const item = resultado.data.items[i];
    if (!producto) {
      return NextResponse.json({ error: "Uno de los productos del carrito ya no existe." }, { status: 404 });
    }
    if (producto.estado !== "DISPONIBLE" || !producto.visible || producto.stock < item.cantidad) {
      return NextResponse.json(
        { error: `"${producto.nombre}" ya no tiene stock suficiente disponible.` },
        { status: 409 },
      );
    }
  }

  try {
    // El precio se toma siempre del backend (no del carrito del cliente), para
    // no confiar en un precio que el navegador pueda haber manipulado.
    const itemsPedido = resultado.data.items.map((item, i) => {
      const producto = productos[i]!;
      return {
        productoSlug: producto.id,
        productoNombre: producto.nombre,
        cantidad: item.cantidad,
        precioUnitario: producto.precio,
      };
    });
    const pedido = await comprarCarrito(itemsPedido, resultado.data.puntosACanjear);
    await Promise.all(
      resultado.data.items.map((item) => descontarStockTienda(item.productoId, item.cantidad)),
    );
    return NextResponse.json({ pedido });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos procesar la compra.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
