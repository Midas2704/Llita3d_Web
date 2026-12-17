import { promises as fs } from "fs";
import path from "path";

// Almacenamiento temporal en archivo local mientras no exista el backend FastAPI/Postgres
// de E01/CRM (E03). En un entorno serverless este archivo es efímero: no sustituye
// la persistencia real, solo evita perder datos durante el desarrollo local.
const DATA_DIR = path.join(process.cwd(), ".data");

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export function generarReferencia(prefijo: "SOL" | "CTC") {
  const fecha = new Date();
  const yyyymmdd = fecha.toISOString().slice(0, 10).replace(/-/g, "");
  const aleatorio = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefijo}-${yyyymmdd}-${aleatorio}`;
}

export async function guardarEnvio(archivo: string, registro: Record<string, unknown>) {
  await ensureDataDir();
  const filePath = path.join(DATA_DIR, archivo);
  let existentes: Record<string, unknown>[] = [];
  try {
    const contenido = await fs.readFile(filePath, "utf-8");
    existentes = JSON.parse(contenido);
  } catch {
    existentes = [];
  }
  existentes.push({ ...registro, recibidoEn: new Date().toISOString() });
  await fs.writeFile(filePath, JSON.stringify(existentes, null, 2), "utf-8");
}
