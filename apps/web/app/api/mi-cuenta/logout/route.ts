import { NextResponse } from "next/server";
import { cerrarSesionCliente } from "@/lib/session";

export async function POST() {
  await cerrarSesionCliente();
  return NextResponse.json({ ok: true });
}
