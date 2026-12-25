import { NextResponse } from "next/server";
import { generarModeloDesdeTexto, TripoError } from "@/lib/tripo";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) {
    return NextResponse.json({ error: "Describe el modelo 3D que quieres generar." }, { status: 400 });
  }

  try {
    const resultado = await generarModeloDesdeTexto(prompt);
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
