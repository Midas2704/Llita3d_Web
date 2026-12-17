import { leerColeccion, escribirColeccion } from "./store";
import bcrypt from "bcryptjs";

export type Cliente = {
  id: string;
  nombre: string;
  email: string;
  passwordHash: string;
  telefono: string;
  direccion: string;
  creadoEn: string;
};

const ARCHIVO = "clientes.json";

// Cliente demo precargado para poder probar el portal sin registrarse.
// Password demo: "Llita123" — solo para pruebas locales, ver README.
const SEMILLA: Cliente[] = [
  {
    id: "cli-demo-1",
    nombre: "Camila Rojas",
    email: "camila@example.com",
    passwordHash: bcrypt.hashSync("Llita123", 10),
    telefono: "+56 9 1234 5678",
    direccion: "Av. Siempre Viva 123, Santiago",
    creadoEn: "2026-11-01T12:00:00.000Z",
  },
];

export async function listarClientes(): Promise<Cliente[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function buscarClientePorEmail(email: string): Promise<Cliente | undefined> {
  const clientes = await listarClientes();
  return clientes.find((c) => c.email.toLowerCase() === email.toLowerCase());
}

export async function buscarClientePorId(id: string): Promise<Cliente | undefined> {
  const clientes = await listarClientes();
  return clientes.find((c) => c.id === id);
}

export async function crearCliente(datos: {
  nombre: string;
  email: string;
  password: string;
  telefono: string;
}): Promise<Cliente> {
  const clientes = await listarClientes();
  const nuevo: Cliente = {
    id: `cli-${Date.now()}`,
    nombre: datos.nombre,
    email: datos.email,
    passwordHash: bcrypt.hashSync(datos.password, 10),
    telefono: datos.telefono,
    direccion: "",
    creadoEn: new Date().toISOString(),
  };
  clientes.push(nuevo);
  await escribirColeccion(ARCHIVO, clientes);
  return nuevo;
}

export async function actualizarPerfilCliente(
  email: string,
  datos: Partial<Pick<Cliente, "nombre" | "telefono" | "direccion">>,
): Promise<Cliente | undefined> {
  const clientes = await listarClientes();
  const idx = clientes.findIndex((c) => c.email.toLowerCase() === email.toLowerCase());
  if (idx === -1) return undefined;
  clientes[idx] = { ...clientes[idx], ...datos };
  await escribirColeccion(ARCHIVO, clientes);
  return clientes[idx];
}

export function verificarPassword(cliente: Cliente, password: string): boolean {
  return bcrypt.compareSync(password, cliente.passwordHash);
}
