"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, CheckCircle2 } from "lucide-react";
import type { Pedido } from "@/lib/estados";

export default function AgendarRetiro({ pedido }: { pedido: Pedido }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const retiro = pedido.retiroAgendado;
  const [fecha, setFecha] = useState(retiro?.fechaRetiro ?? "");
  const [hora, setHora] = useState(retiro?.horaRetiro?.slice(0, 5) ?? "");
  const [notas, setNotas] = useState(retiro?.notasCliente ?? "");

  // Solo aplica a pedidos LISTO que el cliente eligió retirar en el taller
  // (regionEnvio null, ver ActualizarEnvioPedidoRequest en apps/api).
  if (pedido.estado !== "LISTO" || pedido.regionEnvio) {
    return null;
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/mi-cuenta/pedidos/${pedido.id}/agendar-retiro`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fechaRetiro: fecha, horaRetiro: hora, notasCliente: notas }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos agendar el retiro.");
        return;
      }
      setMostrarForm(false);
      router.refresh();
    } catch {
      setError("No pudimos agendar el retiro. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  if (retiro && !mostrarForm) {
    return (
      <div className="mt-6 rounded-xl border border-border p-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <CalendarClock size={18} aria-hidden />
          Retiro en el taller
        </h2>
        <p className="mt-2 text-sm">
          Agendado para el <strong>{new Date(`${retiro.fechaRetiro}T00:00:00`).toLocaleDateString("es-CL")}</strong>{" "}
          a las <strong>{retiro.horaRetiro.slice(0, 5)}</strong>.
        </p>
        {retiro.confirmado ? (
          <p className="mt-1 flex items-center gap-1 text-sm font-medium text-primary">
            <CheckCircle2 size={16} aria-hidden /> Confirmado por el equipo.
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">Pendiente de confirmación.</p>
        )}
        <button
          onClick={() => setMostrarForm(true)}
          className="mt-3 text-sm font-medium text-primary hover:underline"
        >
          Reagendar
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="mt-6 space-y-3 rounded-xl border border-primary/30 bg-primary/10 p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-primary">
        <CalendarClock size={18} aria-hidden />
        Agendar retiro en el taller
      </h2>
      <p className="text-sm text-muted-foreground">Tu pedido está listo. Elige cuándo pasarás a retirarlo.</p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Fecha
          <input
            type="date"
            required
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          />
        </label>
        <label className="text-sm">
          Hora
          <input
            type="time"
            required
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          />
        </label>
      </div>
      <label className="block text-sm">
        Notas (opcional)
        <textarea
          rows={2}
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          placeholder="Ej: paso después de las 18:00"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
      </label>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
        >
          {enviando ? "Guardando..." : "Agendar retiro"}
        </button>
        {retiro && (
          <button
            type="button"
            onClick={() => setMostrarForm(false)}
            className="rounded-full border border-border px-5 py-2 text-sm font-medium text-muted-foreground"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
