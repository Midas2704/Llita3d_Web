"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ColorConfigurador, OpcionesConfigurador } from "@/lib/catalogo";

const DEBOUNCE_MS = 300;

// Configurador en vivo de la ficha de producto (RF pedido por Jefa, dic.
// 2026): el cliente elige color de filamento + escala + acabado y ve un
// precio estimado que se recalcula en el backend (ver /catalogo/{slug}/precio-estimado)
// sin recargar la página. Solo para el catálogo a cotización: la tienda de
// compra inmediata no se toca.
export default function Configurador({ slug, nombreProducto }: { slug: string; nombreProducto: string }) {
  const router = useRouter();
  const [opciones, setOpciones] = useState<OpcionesConfigurador | null>(null);
  const [colorId, setColorId] = useState<string>("");
  const [escalaPct, setEscalaPct] = useState<number>(100);
  const [acabado, setAcabado] = useState<string>("Sin acabado");
  const [precio, setPrecio] = useState<number | null>(null);
  const [calculando, setCalculando] = useState(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelado = false;
    fetch(`/api/producto/${encodeURIComponent(slug)}/opciones`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: OpcionesConfigurador | null) => {
        if (cancelado || !data) return;
        setOpciones(data);
        setAcabado(data.acabados[0] ?? "Sin acabado");
        if (data.colores.length > 0) setColorId(data.colores[0].id);
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!opciones || !colorId) return;
    if (temporizador.current) clearTimeout(temporizador.current);
    setCalculando(true);
    temporizador.current = setTimeout(() => {
      fetch(`/api/producto/${encodeURIComponent(slug)}/precio-estimado`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ colorFilamentoId: colorId, escalaPct, acabado }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { precioEstimado: number } | null) => {
          if (data) setPrecio(data.precioEstimado);
        })
        .catch(() => {})
        .finally(() => setCalculando(false));
    }, DEBOUNCE_MS);
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, [slug, colorId, escalaPct, acabado, opciones]);

  if (!opciones || opciones.colores.length === 0) return null;

  const colorElegido = opciones.colores.find((c) => c.id === colorId);

  function cotizarConEstaConfiguracion() {
    const partes = [
      colorElegido ? `Color: ${colorElegido.nombre}` : null,
      `Escala: ${escalaPct}%`,
      `Acabado: ${acabado}`,
    ].filter(Boolean);
    const nota = `Configuración elegida en la ficha de "${nombreProducto}" — ${partes.join(", ")}.`;
    router.push(`/cotizar?producto=${encodeURIComponent(slug)}&nota=${encodeURIComponent(nota)}`);
  }

  return (
    <div className="mt-6 rounded-xl border border-border bg-surface-elevated p-5">
      <p className="font-semibold">Configura tu pieza</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Elige color, escala y acabado para ver un precio estimado. Precio referencial, puede variar según el
        diseño final.
      </p>

      <div className="mt-4">
        <p className="text-sm font-medium">Color de filamento</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {opciones.colores.map((color: ColorConfigurador) => (
            <button
              key={color.id}
              type="button"
              title={`${color.nombre} (${color.material})`}
              onClick={() => setColorId(color.id)}
              className={`h-8 w-8 rounded-full border-2 transition ${
                colorId === color.id ? "border-primary ring-2 ring-primary/40" : "border-border"
              }`}
              style={{ backgroundColor: color.colorHex }}
              aria-label={color.nombre}
            />
          ))}
        </div>
        {colorElegido && <p className="mt-1 text-xs text-muted-foreground">{colorElegido.nombre}</p>}
      </div>

      <div className="mt-4">
        <p className="text-sm font-medium">Escala</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {opciones.escalasPct.map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => setEscalaPct(pct)}
              className={`rounded-full border px-3 py-1 text-sm transition ${
                escalaPct === pct
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-surface text-foreground"
              }`}
            >
              {pct}%
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <p className="text-sm font-medium">Acabado</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {opciones.acabados.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAcabado(a)}
              className={`rounded-full border px-3 py-1 text-sm transition ${
                acabado === a ? "border-primary bg-primary text-white" : "border-border bg-surface text-foreground"
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-lg bg-surface px-4 py-3">
        {opciones.pesoBaseGramos == null ? (
          <p className="text-sm text-muted-foreground">
            Este producto aún no tiene configurado el peso de referencia, así que no podemos estimar cómo
            cambia el precio. Cotiza para que te confirmemos el valor exacto.
          </p>
        ) : (
          <>
            <p className="text-2xl font-bold text-primary">
              {calculando || precio == null ? "Calculando…" : `~$${precio.toLocaleString("es-CL")}`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Precio referencial, puede variar según el diseño final.
            </p>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={cotizarConEstaConfiguracion}
        className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover sm:w-auto"
      >
        Cotizar con esta configuración
      </button>
    </div>
  );
}
