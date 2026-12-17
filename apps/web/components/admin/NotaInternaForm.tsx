"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NotaInternaForm({ clienteId }: { clienteId: string }) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/clientes/${clienteId}/notas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar la nota.");
        return;
      }
      setTexto("");
      router.refresh();
    } catch {
      setError("No pudimos guardar la nota. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4 space-y-3 rounded-xl border border-border p-4">
      <h3 className="font-semibold">Agregar nota interna</h3>
      <p className="text-xs text-muted-foreground">Solo visible para el equipo, nunca para el cliente.</p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <textarea
        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
        rows={3}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Ej: prefiere coordinar entregas por WhatsApp."
      />
      <button
        type="submit"
        disabled={enviando || texto.trim().length < 3}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar nota"}
      </button>
    </form>
  );
}
