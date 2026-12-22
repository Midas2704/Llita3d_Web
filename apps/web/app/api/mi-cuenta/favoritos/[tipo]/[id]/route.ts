import { NextResponse } from "next/server";
import { quitarFavorito } from "@/lib/favoritos";
import { obtenerSesionCliente } from "@/lib/session";
import type { ItemFavoritoTipo } from "@/lib/favoritosCliente";

const TIPOS_VALIDOS: ItemFavoritoTipo[] = ["producto", "tienda", "portafolio"];

type Params = { params: { tipo: string; id: string } };

export async function DELETE(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  if (!TIPOS_VALIDOS.includes(params.tipo as ItemFavoritoTipo)) {
    return NextResponse.json({ error: "Tipo de favorito inválido." }, { status: 400 });
  }

  try {
    await quitarFavorito(params.tipo as ItemFavoritoTipo, decodeURIComponent(params.id));
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos quitar el favorito.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
