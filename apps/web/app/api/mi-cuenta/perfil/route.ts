import { NextResponse } from "next/server";
import { perfilClienteSchema } from "@/lib/validation";
import { actualizarPerfilCliente } from "@/lib/clientes";
import { obtenerSesionCliente } from "@/lib/session";

export async function POST(request: Request) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = perfilClienteSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  await actualizarPerfilCliente(sesion.email, resultado.data);
  return NextResponse.json({ ok: true });
}
