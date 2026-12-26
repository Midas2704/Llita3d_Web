// Cotizador asistido por IA (idea pendiente de Jefa, aún no decidida del todo):
// el cliente adjunta una imagen en /cotizar y se analiza con un modelo con
// visión para sugerir material y complejidad. Queda detrás de un feature
// flag: si no hay OPENAI_API_KEY configurada, la opción ni siquiera aparece
// en el formulario. Límite por IP en memoria del proceso (mismo patrón que
// apps/api/app/core/rate_limit.py; si se escala a varias réplicas habrá que
// migrar a un store compartido). El cupo es configurable desde
// /admin/configuracion (limiteIntentosIaCotizador, ver lib/configuracionGlobal.ts);
// este valor solo se usa como respaldo si la API no responde.
const LIMITE_INTENTOS_DEFECTO = 3;

const PROMPT_FIJO =
  "Analiza esta imagen para impresión 3D. Identifica brevemente qué pieza u objeto es, " +
  "sugiere qué material sería más adecuado para imprimirla (PLA, PETG o TPU) y evalúa su " +
  "nivel de complejidad de impresión (baja, media o alta). Responde en español, en 3-4 " +
  "líneas, sin prometer precio ni plazo.";

const intentosPorIp = new Map<string, number>();

export function iaCotizadorDisponible(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export function intentosRestantes(ip: string, limite: number = LIMITE_INTENTOS_DEFECTO): number {
  return Math.max(0, limite - (intentosPorIp.get(ip) ?? 0));
}

export class LimiteIntentosError extends Error {}

export async function analizarImagenConIA(
  ip: string,
  imagenDataUrl: string,
  limite: number = LIMITE_INTENTOS_DEFECTO,
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("El cotizador con IA no está habilitado.");
  }

  const usados = intentosPorIp.get(ip) ?? 0;
  if (usados >= limite) {
    throw new LimiteIntentosError(`Ya usaste tus ${limite} intentos de análisis con IA para esta solicitud.`);
  }
  intentosPorIp.set(ip, usados + 1);

  const respuesta = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: PROMPT_FIJO },
            { type: "image_url", image_url: { url: imagenDataUrl } },
          ],
        },
      ],
      max_tokens: 300,
    }),
  });

  if (!respuesta.ok) {
    throw new Error("El servicio de IA no respondió correctamente.");
  }

  const data = await respuesta.json();
  const texto = data?.choices?.[0]?.message?.content;
  if (typeof texto !== "string" || !texto.trim()) {
    throw new Error("El servicio de IA no devolvió un resultado.");
  }
  return texto.trim();
}
