import { NextResponse } from "next/server";
import { listarDescuentosVolumenPublico } from "@/lib/descuentosVolumen";

export async function GET() {
  const tramos = await listarDescuentosVolumenPublico();
  return NextResponse.json({ tramos });
}
