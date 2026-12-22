import { NextResponse } from "next/server";
import { descargarCertificadoPedido } from "@/lib/pedidos";
import { obtenerSesionCliente } from "@/lib/session";

type Params = { params: { id: string } };

export async function GET(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const respuesta = await descargarCertificadoPedido(params.id);
  if (!respuesta.ok) {
    const data = await respuesta.json().catch(() => null);
    const mensaje =
      typeof data?.detail === "string" ? data.detail : "No pudimos generar el certificado.";
    return NextResponse.json({ error: mensaje }, { status: respuesta.status });
  }

  return new NextResponse(respuesta.body, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": respuesta.headers.get("content-disposition") ?? "attachment",
    },
  });
}
