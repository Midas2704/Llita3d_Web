import { NextResponse } from "next/server";
import { verificarEmailCliente } from "@/lib/clientes";
import { ApiError } from "@/lib/apiClient";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Falta el token de verificación." }, { status: 400 });
  }

  try {
    const mensaje = await verificarEmailCliente(token);
    return NextResponse.json({ mensaje });
  } catch (error) {
    const mensaje = error instanceof ApiError ? error.message : "No pudimos verificar tu correo.";
    return NextResponse.json({ error: mensaje }, { status: error instanceof ApiError ? error.status : 500 });
  }
}
