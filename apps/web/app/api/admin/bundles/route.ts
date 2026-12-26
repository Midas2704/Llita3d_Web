import { NextResponse } from "next/server";
import { bundleSchema } from "@/lib/validation";
import { crearBundle, listarBundles } from "@/lib/bundles";
import { obtenerSesionStaff } from "@/lib/session";

export async function GET() {
  const bundles = await listarBundles();
  return NextResponse.json({ bundles });
}

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = bundleSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const bundle = await crearBundle(resultado.data);
  return NextResponse.json({ bundle });
}
