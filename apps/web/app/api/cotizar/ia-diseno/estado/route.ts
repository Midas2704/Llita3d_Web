import { NextResponse } from "next/server";
import { estadoIADiseno } from "@/lib/iaDiseno";

export async function GET() {
  try {
    const estado = await estadoIADiseno();
    return NextResponse.json(estado);
  } catch {
    return NextResponse.json({ disponible: false, intentosRestantes: 0 });
  }
}
