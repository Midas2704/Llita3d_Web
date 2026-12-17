import { NextResponse } from "next/server";
import { loginClienteSchema } from "@/lib/validation";
import { buscarClientePorEmail, verificarPassword } from "@/lib/clientes";
import { crearSesionCliente } from "@/lib/session";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = loginClienteSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const cliente = await buscarClientePorEmail(resultado.data.email);
  if (!cliente || !verificarPassword(cliente, resultado.data.password)) {
    return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
  }

  await crearSesionCliente({ tipo: "cliente", email: cliente.email, nombre: cliente.nombre });
  return NextResponse.json({ ok: true });
}
