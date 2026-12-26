import { apiFetch } from "./apiClient";
import { crearSesionCliente, obtenerTokenCliente, obtenerTokenStaff } from "./session";

export type TierCliente = {
  id: string;
  nombre: string;
  descuentoPorcentaje: number;
  descripcion: string;
  colorBadge: string;
  activo: boolean;
  orden: number;
};

export type EventoHistorialTier = {
  fecha: string;
  tierNombre: string | null;
  descuentoPersonalizadoPct: number | null;
  actor: string;
};

export type Cliente = {
  id: string;
  nombre: string;
  email: string;
  telefono: string;
  direccion: string;
  emailVerificado: boolean;
  creadoEn: string;
  tier: TierCliente | null;
  descuentoPersonalizadoPct: number | null;
  descuentoEfectivoPct: number;
  nombreOrganizacion: string;
  tierHistorial: EventoHistorialTier[];
  codigoReferido: string | null;
};

export type Referido = {
  nombre: string;
  email: string;
  creadoEn: string;
  descuentoAplicado: boolean;
  pedidoReferencia: string | null;
};

export type MisReferidos = {
  codigoReferido: string | null;
  referidos: Referido[];
  descuentosAplicados: number;
};

export async function listarTiers(): Promise<TierCliente[]> {
  return apiFetch<TierCliente[]>("/tiers");
}

export async function listarTiersAdmin(): Promise<TierCliente[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<TierCliente[]>("/admin/tiers", { token });
  } catch {
    return [];
  }
}

export async function crearTier(datos: {
  nombre: string;
  descuentoPorcentaje: number;
  descripcion: string;
  colorBadge: string;
  activo: boolean;
  orden: number;
}): Promise<TierCliente> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No hay sesión de staff activa.");
  return apiFetch<TierCliente>("/admin/tiers", { method: "POST", token, body: datos });
}

export async function actualizarTier(
  id: string,
  datos: { nombre: string; descuentoPorcentaje: number; descripcion: string; colorBadge: string; activo: boolean; orden: number },
): Promise<TierCliente> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No hay sesión de staff activa.");
  return apiFetch<TierCliente>(`/admin/tiers/${id}`, { method: "PUT", token, body: datos });
}

export async function eliminarTier(id: string): Promise<void> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No hay sesión de staff activa.");
  await apiFetch<void>(`/admin/tiers/${id}`, { method: "DELETE", token });
}

export async function asignarTierCliente(
  clienteId: string,
  datos: { tierId: string | null; descuentoPersonalizadoPct: number | null; nombreOrganizacion: string },
): Promise<Cliente> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No hay sesión de staff activa.");
  return apiFetch<Cliente>(`/admin/clientes/${clienteId}/tier`, { method: "PUT", token, body: datos });
}

export async function listarClientes(): Promise<Cliente[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<Cliente[]>("/clientes", { token });
}

export async function buscarClientePorId(id: string): Promise<Cliente | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<Cliente>(`/clientes/${id}`, { token });
  } catch {
    return undefined;
  }
}

// Usado solo para que un cliente vea su propio perfil (/mi-cuenta/perfil):
// el parámetro `email` se ignora, el backend siempre responde con el dueño
// del token.
export async function buscarClientePorEmail(_email: string): Promise<Cliente | undefined> {
  const token = await obtenerTokenCliente();
  if (!token) return undefined;
  try {
    return await apiFetch<Cliente>("/clientes/me", { token });
  } catch {
    return undefined;
  }
}

export async function registrarCliente(datos: {
  nombre: string;
  email: string;
  password: string;
  telefono: string;
  codigoReferido?: string;
}): Promise<Cliente> {
  const { cliente, access_token } = await apiFetch<{ cliente: Cliente; access_token: string }>(
    "/clientes/registro",
    { method: "POST", body: datos },
  );
  await crearSesionCliente(access_token);
  return cliente;
}

// Clientes que se registraron usando el código del cliente con sesión
// activa, y cuántos de ellos ya tienen el 5% de descuento aplicado (su
// primera compra, ver /mi-cuenta).
export async function obtenerMisReferidos(): Promise<MisReferidos | undefined> {
  const token = await obtenerTokenCliente();
  if (!token) return undefined;
  try {
    return await apiFetch<MisReferidos>("/clientes/me/referidos", { token });
  } catch {
    return undefined;
  }
}

export async function loginCliente(email: string, password: string): Promise<Cliente> {
  const { cliente, access_token } = await apiFetch<{ cliente: Cliente; access_token: string }>(
    "/clientes/login",
    { method: "POST", body: { email, password } },
  );
  await crearSesionCliente(access_token);
  return cliente;
}

// Siempre responde con el mismo mensaje exista o no el correo (evita revelar
// qué correos tienen cuenta). `token` solo viene presente cuando el backend
// no tiene un proveedor de email configurado (desarrollo/pruebas).
export async function solicitarRecuperacionPassword(
  email: string,
): Promise<{ mensaje: string; token?: string }> {
  return apiFetch<{ mensaje: string; token?: string }>("/clientes/recuperar-contrasena", {
    method: "POST",
    body: { email },
  });
}

export async function restablecerPassword(token: string, password: string): Promise<void> {
  await apiFetch<void>("/clientes/nueva-contrasena", {
    method: "POST",
    body: { token, password },
  });
}

// `email` se ignora: siempre actualiza el perfil del dueño del token de sesión.
export async function actualizarPerfilCliente(
  _email: string,
  datos: { nombre: string; telefono: string; direccion?: string },
): Promise<Cliente | undefined> {
  const token = await obtenerTokenCliente();
  if (!token) return undefined;
  return apiFetch<Cliente>("/clientes/me", {
    method: "PATCH",
    token,
    body: { nombre: datos.nombre, telefono: datos.telefono, direccion: datos.direccion ?? "" },
  });
}

export async function verificarEmailCliente(token: string): Promise<string> {
  const { mensaje } = await apiFetch<{ mensaje: string }>("/clientes/verificar-email", {
    params: { token },
  });
  return mensaje;
}

// Sin RESEND_API_KEY configurada (desarrollo/prueba) el `token` vuelve en la
// respuesta para poder probar el flujo sin depender de email real.
export async function reenviarVerificacionEmail(): Promise<{ mensaje: string; token?: string | null }> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("No hay sesión de cliente activa.");
  return apiFetch<{ mensaje: string; token?: string | null }>("/clientes/reenviar-verificacion", {
    method: "POST",
    token,
  });
}
