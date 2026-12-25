import { NextResponse } from "next/server";
import { reenviarVerificacionEmail } from "@/lib/clientes";
import { ApiError } from "@/lib/apiClient";

export async function POST() {
  try {
    const { mensaje, token } = await reenviarVerificacionEmail();
    // `token` solo viene si el backend no tiene email configurado todavía
    // (desarrollo/pruebas): se expone para poder probar el flujo completo.
    return NextResponse.json({ mensaje, token });
  } catch (error) {
    const mensaje = error instanceof ApiError ? error.message : "No pudimos reenviar el correo.";
    return NextResponse.json({ error: mensaje }, { status: error instanceof ApiError ? error.status : 500 });
  }
}
