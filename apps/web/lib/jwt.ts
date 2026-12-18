import { jwtVerify } from "jose";

// Verifica los JWT emitidos por el backend FastAPI (apps/api/app/core/security.py).
// Comparten el mismo JWT_SECRET vía variables de entorno: este archivo nunca
// emite tokens, solo valida los que ya vinieron firmados por el backend.
const secret = () => new TextEncoder().encode(process.env.JWT_SECRET ?? "");

export type ClaimsStaff = {
  sub: string;
  type: "staff";
  roles: string[];
  nombre?: string;
  email?: string;
};

export type ClaimsCliente = {
  sub: string;
  type: "cliente";
  nombre: string;
  email: string;
};

export async function verificarTokenStaff(token: string | undefined): Promise<ClaimsStaff | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (payload.type !== "staff") return null;
    return payload as unknown as ClaimsStaff;
  } catch {
    return null;
  }
}

export async function verificarTokenCliente(token: string | undefined): Promise<ClaimsCliente | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (payload.type !== "cliente") return null;
    return payload as unknown as ClaimsCliente;
  } catch {
    return null;
  }
}
