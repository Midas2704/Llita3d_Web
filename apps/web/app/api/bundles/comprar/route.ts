import { NextResponse } from "next/server";
import { comprarBundleSchema } from "@/lib/validation";
import { obtenerBundle, descontarStockBundle } from "@/lib/bundles";
import { comprarDirecto } from "@/lib/pedidos";
import { obtenerSesionCliente } from "@/lib/session";

// Compra de un pack (/tienda, /bundles): mismo patrón que /api/tienda/comprar,
// reutilizando POST /pedidos/compra-directa (ver apps/api), que no distingue
// entre un producto de tienda y un bundle: ambos son "compra inmediata" con
// precio fijo conocido de antemano.
export async function POST(request: Request) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "Debes iniciar sesión para comprar." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = comprarBundleSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const bundle = await obtenerBundle(resultado.data.bundleId);
  if (!bundle) {
    return NextResponse.json({ error: "Pack no encontrado." }, { status: 404 });
  }
  if (bundle.estado !== "DISPONIBLE" || !bundle.visible || bundle.stock < resultado.data.cantidad) {
    return NextResponse.json({ error: "Este pack ya no tiene stock disponible." }, { status: 409 });
  }

  try {
    const pedido = await comprarDirecto({
      productoSlug: bundle.id,
      productoNombre: bundle.nombre,
      cantidad: resultado.data.cantidad,
      precioUnitario: bundle.precio,
    });
    await descontarStockBundle(bundle.id, resultado.data.cantidad);
    return NextResponse.json({ pedido });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos procesar la compra.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
