import { NextResponse } from "next/server";
import {
  LimiteIntentosError,
  analizarImagenConIA,
  iaCotizadorDisponible,
  intentosRestantes,
} from "@/lib/iaCotizador";
import { obtenerConfiguracionGlobal } from "@/lib/configuracionGlobal";

const TIPOS_PERMITIDOS = ["image/png", "image/jpeg", "image/webp"];
const TAMANO_MAXIMO_BYTES = 8 * 1024 * 1024;

function obtenerIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "desconocida";
}

export async function GET(request: Request) {
  const disponible = iaCotizadorDisponible();
  const config = await obtenerConfiguracionGlobal();
  return NextResponse.json({
    disponible,
    intentosRestantes: disponible ? intentosRestantes(obtenerIp(request), config.limiteIntentosIaCotizador) : 0,
  });
}

export async function POST(request: Request) {
  if (!iaCotizadorDisponible()) {
    return NextResponse.json({ error: "El cotizador con IA no está disponible por ahora." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const imagen = typeof body?.imagen === "string" ? body.imagen : null;
  if (!imagen || !imagen.startsWith("data:")) {
    return NextResponse.json({ error: "Adjunta una imagen válida." }, { status: 400 });
  }

  const [, mimeType] = /^data:([^;]+);base64,/.exec(imagen) ?? [];
  if (!mimeType || !TIPOS_PERMITIDOS.includes(mimeType)) {
    return NextResponse.json({ error: "Formato de imagen no soportado (usa JPG, PNG o WEBP)." }, { status: 400 });
  }
  if (imagen.length > TAMANO_MAXIMO_BYTES) {
    return NextResponse.json({ error: "La imagen es demasiado grande (máximo 8MB)." }, { status: 400 });
  }

  const ip = obtenerIp(request);
  const config = await obtenerConfiguracionGlobal();
  try {
    const resultado = await analizarImagenConIA(ip, imagen, config.limiteIntentosIaCotizador);
    return NextResponse.json({ resultado, intentosRestantes: intentosRestantes(ip, config.limiteIntentosIaCotizador) });
  } catch (error) {
    if (error instanceof LimiteIntentosError) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }
    return NextResponse.json(
      { error: "No pudimos analizar la imagen. Intenta nuevamente." },
      { status: 502 },
    );
  }
}
