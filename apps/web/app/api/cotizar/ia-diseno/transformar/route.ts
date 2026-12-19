import { NextResponse } from "next/server";
import { transformarImagenConIA, IADisenoError } from "@/lib/iaDiseno";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const imagenBase64 = typeof body?.imagenBase64 === "string" ? body.imagenBase64 : "";
  if (!imagenBase64) {
    return NextResponse.json({ error: "Adjunta una imagen válida." }, { status: 400 });
  }

  try {
    const resultado = await transformarImagenConIA(imagenBase64);
    return NextResponse.json(resultado);
  } catch (error) {
    if (error instanceof IADisenoError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "No pudimos generar el diseño. Intenta nuevamente." }, { status: 502 });
  }
}
