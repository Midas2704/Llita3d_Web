import { NextResponse } from "next/server";
import { agregarFavoritoSchema } from "@/lib/validation";
import { agregarFavorito, listarFavoritos } from "@/lib/favoritos";
import { obtenerSesionCliente } from "@/lib/session";

export async function GET() {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const favoritos = await listarFavoritos();
  return NextResponse.json({ favoritos });
}

export async function POST(request: Request) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = agregarFavoritoSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const favorito = await agregarFavorito(resultado.data.itemTipo, resultado.data.itemId);
    return NextResponse.json({ favorito });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos agregar el favorito.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
