"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OportunidadForm() {
  const router = useRouter();
  const [titulo, setTitulo] = useState("");
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteEmail, setClienteEmail] = useState("");
  const [clienteTelefono, setClienteTelefono] = useState("");
  const [valorEstimado, setValorEstimado] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/oportunidades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titulo,
          clienteNombre,
          clienteEmail,
          clienteTelefono,
          valorEstimado: valorEstimado === "" ? undefined : Number(valorEstimado),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos crear la oportunidad.");
        return;
      }
      router.push(`/admin/oportunidades/${data.oportunidad.id}`);
      router.refresh();
    } catch {
      setError("No pudimos crear la oportunidad. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-6 max-w-xl space-y-4 rounded-xl border border-border p-4">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Título
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Ej: Trofeos para campeonato local"
        />
      </label>

      <label className="block text-sm font-medium">
        Nombre del cliente
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={clienteNombre}
          onChange={(e) => setClienteNombre(e.target.value)}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Email del cliente
          <input
            type="email"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={clienteEmail}
            onChange={(e) => setClienteEmail(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Teléfono del cliente
          <input
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={clienteTelefono}
            onChange={(e) => setClienteTelefono(e.target.value)}
          />
        </label>
      </div>

      <label className="block text-sm font-medium">
        Valor estimado (CLP, opcional)
        <input
          type="number"
          min={0}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={valorEstimado}
          onChange={(e) => setValorEstimado(e.target.value)}
        />
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Creando..." : "Crear oportunidad"}
      </button>
    </form>
  );
}
