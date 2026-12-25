import { NextResponse } from "next/server";
import { estadoTripo } from "@/lib/tripo";

export async function GET() {
  try {
    const estado = await estadoTripo();
    return NextResponse.json(estado);
  } catch {
    return NextResponse.json({ disponible: false, intentosRestantes: 0 });
  }
}
