import { NextResponse } from "next/server";
import { crearNotaInternaSchema } from "@/lib/validation";
import { crearNota, listarNotasDeCliente } from "@/lib/notasInternas";
import { buscarClientePorId } from "@/lib/clientes";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "CRM"];

export async function POST(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const cliente = await buscarClientePorId(params.id);
  if (!cliente) {
    return NextResponse.json({ error: "Cliente no encontrado." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = crearNotaInternaSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const nota = await crearNota({ clienteId: cliente.id, autor: sesion.nombre, texto: resultado.data.texto });
  const notas = await listarNotasDeCliente(cliente.id);
  return NextResponse.json({ nota, notas });
}
