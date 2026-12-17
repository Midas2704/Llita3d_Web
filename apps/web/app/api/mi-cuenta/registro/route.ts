import { NextResponse } from "next/server";
import { registroClienteSchema } from "@/lib/validation";
import { buscarClientePorEmail, crearCliente } from "@/lib/clientes";
import { crearSesionCliente } from "@/lib/session";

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

  const existente = await buscarClientePorEmail(resultado.data.email);
  if (existente) {
    return NextResponse.json({ error: "Ya existe una cuenta con ese correo." }, { status: 409 });
  }

  const cliente = await crearCliente(resultado.data);
  await crearSesionCliente({ tipo: "cliente", email: cliente.email, nombre: cliente.nombre });
  return NextResponse.json({ ok: true });
}
