import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/apiClient";
import { cerrarSesionStaff, obtenerTokenStaff } from "@/lib/session";

export async function POST() {
  const token = await obtenerTokenStaff();
  if (token) {
    // Deja registro en la bitácora de seguridad (audit_log); si falla no
    // bloquea el cierre de sesión en el navegador.
    await apiFetch("/auth/logout", { method: "POST", token }).catch(() => undefined);
  }
  await cerrarSesionStaff();
  return NextResponse.json({ ok: true });
}
