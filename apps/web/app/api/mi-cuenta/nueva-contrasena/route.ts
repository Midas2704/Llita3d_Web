import { NextResponse } from "next/server";
import { nuevaPasswordSchema } from "@/lib/validation";
import { restablecerPassword } from "@/lib/clientes";
import { ApiError } from "@/lib/apiClient";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = nuevaPasswordSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    await restablecerPassword(resultado.data.token, resultado.data.password);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const mensaje =
      error instanceof ApiError ? error.message : "No pudimos restablecer tu contraseña.";
    return NextResponse.json({ error: mensaje }, { status: error instanceof ApiError ? error.status : 500 });
  }
}
