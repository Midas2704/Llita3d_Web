import { NextResponse } from "next/server";
import { listarTarifasEnvioActivas } from "@/lib/tarifasEnvio";

export async function GET() {
  const tarifas = await listarTarifasEnvioActivas();
  return NextResponse.json({ tarifas });
}
