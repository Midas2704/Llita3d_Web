import { NextResponse } from "next/server";
import { cotizacionExpressSchema } from "@/lib/validation";
import { crearSolicitudCotizacion } from "@/lib/submissions";

// RF-WEB-COT-EXPRESS: cotización express de un solo paso (foto + teléfono +
// descripción breve), sin el wizard de 3 pasos del cotizador completo. Se
// guarda como la misma Submission SOL-xxxx, marcada con canal "EXPRESS" para
// distinguirla en /admin/solicitudes.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = cotizacionExpressSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const referencia = await crearSolicitudCotizacion({ ...resultado.data, canal: "EXPRESS" });

  return NextResponse.json({ referencia });
}
