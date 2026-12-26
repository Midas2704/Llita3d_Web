import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { reclamarMision } from "@/lib/misiones";
import { obtenerSesionCliente } from "@/lib/session";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  try {
    const completada = await reclamarMision(id, body.urlEvidencia || undefined, body.notaCliente || undefined);
    return NextResponse.json({ completada });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "No pudimos reclamar la misión." }, { status: 500 });
  }
}
