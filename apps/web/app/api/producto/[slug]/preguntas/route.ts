import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { crearPreguntaProducto } from "@/lib/preguntasProducto";
import { crearPreguntaProductoSchema } from "@/lib/validation";

type Params = { params: { slug: string } };

export async function POST(request: Request, { params }: Params) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = crearPreguntaProductoSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const pregunta = await crearPreguntaProducto(params.slug, resultado.data);
    return NextResponse.json({ pregunta }, { status: 201 });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
