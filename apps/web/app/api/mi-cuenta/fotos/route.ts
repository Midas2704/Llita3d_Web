import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { listarMisFotos, subirMiFoto } from "@/lib/ugc";
import { obtenerSesionCliente } from "@/lib/session";

export async function GET() {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const fotos = await listarMisFotos();
  return NextResponse.json({ fotos });
}

export async function POST(request: Request) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const foto = await subirMiFoto(formData);
    return NextResponse.json({ foto });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
