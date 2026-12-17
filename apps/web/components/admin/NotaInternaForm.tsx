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
    <form onSubmit={enviar} className="mt-4 space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
      <h3 className="font-semibold">Agregar nota interna</h3>
      <p className="text-xs text-neutral-500">Solo visible para el equipo, nunca para el cliente.</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <textarea
        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        rows={3}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Ej: prefiere coordinar entregas por WhatsApp."
      />
      <button
        type="submit"
        disabled={enviando || texto.trim().length < 3}
        className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700 disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar nota"}
      </button>
    </form>
  );
}
