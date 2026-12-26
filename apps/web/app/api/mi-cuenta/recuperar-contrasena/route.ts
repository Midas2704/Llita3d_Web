import { NextResponse } from "next/server";
import { recuperarPasswordSchema } from "@/lib/validation";
import { solicitarRecuperacionPassword } from "@/lib/clientes";
import { ApiError } from "@/lib/apiClient";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = recuperarPasswordSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const { mensaje, token } = await solicitarRecuperacionPassword(resultado.data.email);
    // `token` solo viene si el backend no tiene email configurado todavía
    // (desarrollo/pruebas): se expone para poder probar el flujo completo.
    return NextResponse.json({ mensaje, token });
  } catch (error) {
    const mensaje = error instanceof ApiError ? error.message : "No pudimos procesar la solicitud.";
    return NextResponse.json({ error: mensaje }, { status: error instanceof ApiError ? error.status : 500 });
  }
}
