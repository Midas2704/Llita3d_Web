import { NextResponse } from "next/server";
import { eliminarMiFoto } from "@/lib/ugc";
import { obtenerSesionCliente } from "@/lib/session";

type Params = { params: { id: string } };

export async function DELETE(request: Request, { params }: Params) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const ok = await eliminarMiFoto(params.id);
  if (!ok) {
    return NextResponse.json({ error: "No se pudo eliminar la foto." }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
