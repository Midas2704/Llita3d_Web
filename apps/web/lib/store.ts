import { promises as fs } from "fs";
import path from "path";

// Almacenamiento temporal en archivos locales mientras no exista el backend
// FastAPI/Postgres real para estos dominios (CRM/E03, Producción/E04, Portal/E06).
// En un entorno serverless este archivo es efímero: no sustituye la persistencia
// real, solo permite probar los flujos de portal cliente y panel admin con datos
// de ejemplo. Supuesto a confirmar con el negocio antes de pasar a producción.
const DATA_DIR = path.join(process.cwd(), ".data");

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function leerColeccion<T>(archivo: string, semilla: T[]): Promise<T[]> {
  await ensureDataDir();
  const filePath = path.join(DATA_DIR, archivo);
  try {
    const contenido = await fs.readFile(filePath, "utf-8");
    return JSON.parse(contenido) as T[];
  } catch {
    await fs.writeFile(filePath, JSON.stringify(semilla, null, 2), "utf-8");
    return semilla;
  }
}

export async function escribirColeccion<T>(archivo: string, datos: T[]): Promise<void> {
  await ensureDataDir();
  const filePath = path.join(DATA_DIR, archivo);
  await fs.writeFile(filePath, JSON.stringify(datos, null, 2), "utf-8");
}
