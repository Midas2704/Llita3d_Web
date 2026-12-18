import { NextResponse } from "next/server";
import { productoTiendaSchema } from "@/lib/validation";
import { crearProductoTienda, listarProductosTienda } from "@/lib/tienda";
import { obtenerSesionStaff } from "@/lib/session";

export async function GET() {
  const productos = await listarProductosTienda();
  return NextResponse.json({ productos });
}

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = productoTiendaSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const producto = await crearProductoTienda(resultado.data);
  return NextResponse.json({ producto });
}
