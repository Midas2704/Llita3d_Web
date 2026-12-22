import { NextResponse } from "next/server";
import { listarColoresDisponibles } from "@/lib/inventario";
import type { MaterialFilamento } from "@/lib/estadosInventario";

// Colores de filamento con stock disponible, para el selector visual del
// paso 1 de /cotizar. Sin autenticación: solo expone color/material.
export async function GET(request: Request) {
  const material = new URL(request.url).searchParams.get("material") as MaterialFilamento | null;
  try {
    const colores = await listarColoresDisponibles(material ?? undefined);
    return NextResponse.json({ colores });
  } catch {
    return NextResponse.json({ colores: [] });
  }
}
