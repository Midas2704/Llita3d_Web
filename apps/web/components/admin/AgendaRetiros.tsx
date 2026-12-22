"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, CheckCircle2, Clock } from "lucide-react";
import type { RetiroAgenda } from "@/lib/retiros";

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function inicioDeSemana(fecha: Date): Date {
  const copia = new Date(fecha);
  const dia = (copia.getDay() + 6) % 7; // 0 = lunes
  copia.setDate(copia.getDate() - dia);
  copia.setHours(0, 0, 0, 0);
  return copia;
}

function aIsoFecha(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

export default function AgendaRetiros({ retiros }: { retiros: RetiroAgenda[] }) {
  const router = useRouter();
  const [inicioSemana, setInicioSemana] = useState(() => inicioDeSemana(new Date()));
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dias = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const fecha = new Date(inicioSemana);
        fecha.setDate(fecha.getDate() + i);
        return fecha;
      }),
    [inicioSemana],
  );

  const porFecha = useMemo(() => {
    const mapa = new Map<string, RetiroAgenda[]>();
    for (const retiro of retiros) {
      const lista = mapa.get(retiro.fechaRetiro) ?? [];
      lista.push(retiro);
      mapa.set(retiro.fechaRetiro, lista);
    }
    for (const lista of mapa.values()) {
      lista.sort((a, b) => a.horaRetiro.localeCompare(b.horaRetiro));
    }
    return mapa;
  }, [retiros]);

  async function confirmar(id: string) {
    setConfirmando(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/retiros/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmado: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos confirmar el retiro.");
        return;
      }
      router.refresh();
    } catch {
      setError("No pudimos confirmar el retiro. Revisa tu conexión.");
    } finally {
      setConfirmando(null);
    }
  }

  const hoy = aIsoFecha(new Date());

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => setInicioSemana((s) => new Date(s.getFullYear(), s.getMonth(), s.getDate() - 7))}
          className="flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:border-primary hover:text-primary"
        >
          <ChevronLeft size={16} aria-hidden /> Semana anterior
        </button>
        <p className="text-sm font-semibold">
          {dias[0].toLocaleDateString("es-CL", { day: "numeric", month: "short" })} –{" "}
          {dias[6].toLocaleDateString("es-CL", { day: "numeric", month: "short" })}
        </p>
        <button
          onClick={() => setInicioSemana((s) => new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7))}
          className="flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:border-primary hover:text-primary"
        >
          Semana siguiente <ChevronRight size={16} aria-hidden />
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-7">
        {dias.map((fecha, i) => {
          const iso = aIsoFecha(fecha);
          const delDia = porFecha.get(iso) ?? [];
          return (
            <div
              key={iso}
              className={`min-h-[140px] rounded-xl border p-2 ${
                iso === hoy ? "border-primary/50 bg-primary/5" : "border-border"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {DIAS[i]} {fecha.getDate()}
              </p>
              <div className="mt-2 space-y-2">
                {delDia.map((retiro) => (
                  <div key={retiro.id} className="rounded-lg border border-border bg-surface p-2 text-xs">
                    <p className="flex items-center gap-1 font-semibold">
                      <Clock size={12} aria-hidden /> {retiro.horaRetiro.slice(0, 5)}
                    </p>
                    <Link
                      href={`/admin/pedidos/${retiro.pedidoId}`}
                      className="block truncate text-primary hover:underline"
                    >
                      {retiro.pedidoReferencia}
                    </Link>
                    <p className="truncate text-muted-foreground">{retiro.productoNombre}</p>
                    {retiro.confirmado ? (
                      <p className="mt-1 flex items-center gap-1 font-medium text-primary">
                        <CheckCircle2 size={12} aria-hidden /> Confirmado
                      </p>
                    ) : (
                      <button
                        onClick={() => confirmar(retiro.id)}
                        disabled={confirmando === retiro.id}
                        className="mt-1 w-full rounded-full bg-primary px-2 py-1 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        {confirmando === retiro.id ? "Confirmando..." : "Confirmar"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
