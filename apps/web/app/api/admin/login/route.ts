import { NextResponse } from "next/server";
import { loginStaffSchema } from "@/lib/validation";
import { apiFetch, ApiError } from "@/lib/apiClient";
import { crearSesionStaff } from "@/lib/session";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = loginStaffSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const { access_token } = await apiFetch<{ access_token: string }>("/auth/login", {
      method: "POST",
      body: resultado.data,
    });
    await crearSesionStaff(access_token);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const mensaje = error instanceof ApiError ? error.message : "No pudimos iniciar sesión.";
    return NextResponse.json({ error: mensaje }, { status: error instanceof ApiError ? error.status : 500 });
  }
}
