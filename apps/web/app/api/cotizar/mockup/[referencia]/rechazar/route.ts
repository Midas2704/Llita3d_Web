import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { rechazarMockupPublico } from "@/lib/submissions";

type Params = { params: { referencia: string } };

export async function POST(request: Request, { params }: Params) {
  const payload = await request.json().catch(() => null);
  const comentario = typeof payload?.comentario === "string" ? payload.comentario : "";
  if (comentario.trim().length < 3) {
    return NextResponse.json({ error: "Cuéntanos qué cambios necesitas (mínimo 3 caracteres)." }, { status: 400 });
  }

  try {
    const mockup = await rechazarMockupPublico(params.referencia, comentario);
    return NextResponse.json(mockup);
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
