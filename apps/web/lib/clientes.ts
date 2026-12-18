import { apiFetch } from "./apiClient";
import { crearSesionCliente, obtenerTokenCliente, obtenerTokenStaff } from "./session";

export type Cliente = {
  id: string;
  nombre: string;
  email: string;
  telefono: string;
  direccion: string;
  creadoEn: string;
};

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
}): Promise<Cliente> {
  const { cliente, access_token } = await apiFetch<{ cliente: Cliente; access_token: string }>(
    "/clientes/registro",
    { method: "POST", body: datos },
  );
  await crearSesionCliente(access_token);
  return cliente;
}

export async function loginCliente(email: string, password: string): Promise<Cliente> {
  const { cliente, access_token } = await apiFetch<{ cliente: Cliente; access_token: string }>(
    "/clientes/login",
    { method: "POST", body: { email, password } },
  );
  await crearSesionCliente(access_token);
  return cliente;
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
