import { NextResponse } from "next/server";
import { productoSchema } from "@/lib/validation";
import { crearProducto, listarProductos } from "@/lib/catalogo";
import { obtenerSesionStaff } from "@/lib/session";

export async function GET() {
  const productos = await listarProductos();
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

  const resultado = productoSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const producto = await crearProducto(resultado.data);
  return NextResponse.json({ producto });
}
