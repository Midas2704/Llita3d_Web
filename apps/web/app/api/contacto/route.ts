import { NextResponse } from "next/server";
import { contactoSchema } from "@/lib/validation";
import { generarReferencia, guardarEnvio } from "@/lib/submissions";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = contactoSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const referencia = generarReferencia("CTC");

  await guardarEnvio("mensajes-contacto.json", {
    referencia,
    ...resultado.data,
  });

  return NextResponse.json({ referencia });
}
