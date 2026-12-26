import { NextResponse } from "next/server";
import { obtenerOpcionesConfigurador } from "@/lib/catalogo";

type Params = { params: { slug: string } };

export async function GET(_request: Request, { params }: Params) {
  const opciones = await obtenerOpcionesConfigurador(params.slug);
  if (!opciones) {
    return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
  }
  return NextResponse.json(opciones);
}
