import { NextResponse } from "next/server";
import { precioEstimadoConfiguradorSchema } from "@/lib/validation";
import { estimarPrecioConfigurador } from "@/lib/catalogo";

type Params = { params: { slug: string } };

export async function POST(request: Request, { params }: Params) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = precioEstimadoConfiguradorSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa las opciones elegidas.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const precio = await estimarPrecioConfigurador(params.slug, resultado.data);
  if (!precio) {
    return NextResponse.json({ error: "No pudimos estimar el precio." }, { status: 404 });
  }
  return NextResponse.json(precio);
}
