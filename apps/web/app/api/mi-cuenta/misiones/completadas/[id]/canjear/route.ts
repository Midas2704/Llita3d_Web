import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { canjearRecompensa } from "@/lib/misiones";
import { obtenerSesionCliente } from "@/lib/session";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const { id } = await params;

  try {
    const resultado = await canjearRecompensa(id);
    return NextResponse.json(resultado);
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "No pudimos canjear la recompensa." }, { status: 500 });
  }
}
