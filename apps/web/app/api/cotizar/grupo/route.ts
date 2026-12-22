import { NextResponse } from "next/server";
import { cotizacionGrupalSchema } from "@/lib/validation";
import { crearSolicitudCotizacion } from "@/lib/submissions";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = cotizacionGrupalSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  // Mismo endpoint SOL que una cotización normal; se marca tipoSolicitud en
  // `datos` para que /admin/solicitudes la distinga (sin tipo ni tabla nuevos).
  const referencia = await crearSolicitudCotizacion({
    ...resultado.data,
    tipoSolicitud: "COTIZACION_GRUPAL",
  });

  return NextResponse.json({ referencia });
}
