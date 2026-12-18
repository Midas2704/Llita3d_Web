import { NextResponse } from "next/server";
import { registroClienteSchema } from "@/lib/validation";
import { registrarCliente } from "@/lib/clientes";
import { ApiError } from "@/lib/apiClient";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = registroClienteSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    await registrarCliente(resultado.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const mensaje = error instanceof ApiError ? error.message : "No pudimos crear tu cuenta.";
    return NextResponse.json({ error: mensaje }, { status: error instanceof ApiError ? error.status : 500 });
  }
}
