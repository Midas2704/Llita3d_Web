import { NextResponse } from "next/server";
import { loginStaffSchema } from "@/lib/validation";
import { buscarStaffPorEmail, verificarPasswordStaff } from "@/lib/staff";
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

  const staff = buscarStaffPorEmail(resultado.data.email);
  if (!staff || !verificarPasswordStaff(staff, resultado.data.password)) {
    return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
  }

  await crearSesionStaff({ tipo: "staff", email: staff.email, nombre: staff.nombre, rol: staff.rol });
  return NextResponse.json({ ok: true });
}
