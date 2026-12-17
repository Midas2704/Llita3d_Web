import { NextResponse } from "next/server";
import { cerrarSesionStaff } from "@/lib/session";

export async function POST() {
  await cerrarSesionStaff();
  return NextResponse.json({ ok: true });
}
