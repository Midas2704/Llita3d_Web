import { NextResponse } from "next/server";
import { generarModeloDesdeImagen, TripoError } from "@/lib/tripo";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const imagenBase64 = typeof body?.imagenBase64 === "string" ? body.imagenBase64 : "";
  if (!imagenBase64) {
    return NextResponse.json({ error: "Adjunta una imagen válida." }, { status: 400 });
  }

  try {
    const resultado = await generarModeloDesdeImagen(imagenBase64);
    return NextResponse.json(resultado);
  } catch (error) {
    if (error instanceof TripoError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "No pudimos generar el modelo 3D. Intenta nuevamente." },
      { status: 502 },
    );
  }
}
