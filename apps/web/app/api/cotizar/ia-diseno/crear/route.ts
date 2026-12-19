import { NextResponse } from "next/server";
import { crearDisenoDesdeCero, IADisenoError } from "@/lib/iaDiseno";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const descripcion = typeof body?.descripcion === "string" ? body.descripcion.trim() : "";
  if (!descripcion) {
    return NextResponse.json({ error: "Describe el diseño que quieres crear." }, { status: 400 });
  }

  try {
    const resultado = await crearDisenoDesdeCero({
      descripcion,
      colores: typeof body?.colores === "string" ? body.colores : undefined,
      logoBase64: typeof body?.logoBase64 === "string" ? body.logoBase64 : undefined,
    });
    return NextResponse.json(resultado);
  } catch (error) {
    if (error instanceof IADisenoError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "No pudimos generar el diseño. Intenta nuevamente." }, { status: 502 });
  }
}
