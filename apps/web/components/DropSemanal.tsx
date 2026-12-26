"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flame, Timer } from "lucide-react";
import type { Drop } from "@/lib/estadosDrops";

function tiempoRestante(fechaLanzamiento: string): {
  terminado: boolean;
  dias: number;
  horas: number;
  minutos: number;
  segundos: number;
} {
  const diffMs = new Date(fechaLanzamiento).getTime() - Date.now();
  if (diffMs <= 0) return { terminado: true, dias: 0, horas: 0, minutos: 0, segundos: 0 };
  const segundosTotales = Math.floor(diffMs / 1000);
  return {
    terminado: false,
    dias: Math.floor(segundosTotales / 86400),
    horas: Math.floor((segundosTotales % 86400) / 3600),
    minutos: Math.floor((segundosTotales % 3600) / 60),
    segundos: segundosTotales % 60,
  };
}

export default function DropSemanal({ drop, sesionActiva }: { drop: Drop; sesionActiva: boolean }) {
  const router = useRouter();
  const [restante, setRestante] = useState(() => tiempoRestante(drop.fechaLanzamiento));
  const [comprando, setComprando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setRestante(tiempoRestante(drop.fechaLanzamiento)), 1000);
    return () => clearInterval(id);
  }, [drop.fechaLanzamiento]);

  const lanzado = restante.terminado;
  const agotado = drop.unidadesDisponibles <= 0;
  const totalUnidades = drop.unidadesDisponibles + drop.unidadesVendidas;
  const pctVendido = totalUnidades > 0 ? Math.round((drop.unidadesVendidas / totalUnidades) * 100) : 0;

  async function comprar() {
    setComprando(true);
    setError(null);
    try {
      const res = await fetch("/api/drops/comprar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cantidad: 1 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos procesar la compra.");
        return;
      }
      router.push(`/mi-cuenta/pedidos/${data.pedido.id}/pago`);
    } catch {
      setError("No pudimos procesar la compra. Revisa tu conexión.");
    } finally {
      setComprando(false);
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-[#0a0a12] text-white shadow-2xl shadow-primary/20">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/30 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-accent/25 blur-3xl"
        />
        <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-2 lg:items-center">
          <div className="overflow-hidden rounded-2xl border border-white/10">
            {drop.fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={drop.fotoUrl} alt={drop.titulo} className="aspect-square w-full object-cover" />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center bg-white/5 text-white/40">
                Sin foto
              </div>
            )}
          </div>

          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
              <Flame size={14} aria-hidden />
              Drop semanal · Edición limitada
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{drop.titulo}</h2>
            {drop.descripcion && <p className="mt-3 text-white/70">{drop.descripcion}</p>}

            <p className="mt-5 text-2xl font-bold">${drop.precio.toLocaleString("es-CL")}</p>

            <div className="mt-4">
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all"
                  style={{ width: `${Math.min(pctVendido, 100)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-white/60">
                {drop.unidadesVendidas} de {totalUnidades} unidades vendidas
                {agotado && !drop.unidadesVendidas ? "" : agotado ? " · ¡Agotado!" : ""}
              </p>
            </div>

            {!lanzado ? (
              <div className="mt-6">
                <p className="flex items-center gap-2 text-sm text-white/60">
                  <Timer size={16} aria-hidden />
                  Se lanza en:
                </p>
                <div className="mt-2 flex gap-3 text-center">
                  {[
                    { valor: restante.dias, etiqueta: "días" },
                    { valor: restante.horas, etiqueta: "hrs" },
                    { valor: restante.minutos, etiqueta: "min" },
                    { valor: restante.segundos, etiqueta: "seg" },
                  ].map((bloque) => (
                    <div key={bloque.etiqueta} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                      <p className="text-xl font-bold tabular-nums">{String(bloque.valor).padStart(2, "0")}</p>
                      <p className="text-[10px] uppercase tracking-wide text-white/50">{bloque.etiqueta}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-6">
                {error && <p className="mb-2 text-sm text-destructive">{error}</p>}
                {agotado ? (
                  <button
                    disabled
                    className="w-full rounded-full border border-white/20 py-3 text-sm font-semibold text-white/50 sm:w-auto sm:px-8"
                  >
                    Agotado
                  </button>
                ) : !sesionActiva ? (
                  <Link
                    href="/mi-cuenta/login"
                    className="inline-block w-full rounded-full bg-primary py-3 text-center text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover sm:w-auto sm:px-8"
                  >
                    Inicia sesión para comprar
                  </Link>
                ) : (
                  <button
                    onClick={comprar}
                    disabled={comprando}
                    className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60 sm:w-auto sm:px-8"
                  >
                    {comprando ? "Procesando..." : "Comprar ahora"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
