"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Pedido } from "@/lib/estados";
import EtiquetaChip from "@/components/EtiquetaChip";

export default function EditorEtiquetas({
  pedido,
  sugerencias,
}: {
  pedido: Pedido;
  sugerencias: string[];
}) {
  const router = useRouter();
  const [etiquetas, setEtiquetas] = useState<string[]>(pedido.etiquetas ?? []);
  const [valor, setValor] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const opcionesSugeridas = sugerencias.filter(
    (s) => !etiquetas.includes(s) && (valor === "" || s.toLowerCase().includes(valor.toLowerCase())),
  );

  async function guardar(nuevas: string[]) {
    setGuardando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/pedidos/${pedido.id}/etiquetas`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ etiquetas: nuevas }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar las etiquetas.");
        return;
      }
      setEtiquetas(nuevas);
      router.refresh();
    } catch {
      setError("No pudimos guardar las etiquetas. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  }

  function agregar(etiqueta: string) {
    const texto = etiqueta.trim();
    if (!texto || etiquetas.includes(texto)) {
      setValor("");
      return;
    }
    setValor("");
    guardar([...etiquetas, texto]);
  }

  function quitar(etiqueta: string) {
    guardar(etiquetas.filter((e) => e !== etiqueta));
  }

  return (
    <div className="mt-6 rounded-xl border border-border p-4">
      <h2 className="text-lg font-semibold">Etiquetas</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Agrupa este pedido por evento, club o campaña.
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {etiquetas.length === 0 && <span className="text-sm text-muted-foreground">Sin etiquetas.</span>}
        {etiquetas.map((etiqueta) => (
          <EtiquetaChip key={etiqueta} etiqueta={etiqueta} onRemove={() => quitar(etiqueta)} />
        ))}
      </div>

      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}

      <div className="relative mt-3">
        <input
          type="text"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              agregar(valor);
            }
          }}
          disabled={guardando}
          placeholder="Nueva etiqueta y Enter..."
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
        {valor && opcionesSugeridas.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full rounded-lg border border-border bg-surface shadow-lg">
            {opcionesSugeridas.slice(0, 6).map((sugerencia) => (
              <li key={sugerencia}>
                <button
                  type="button"
                  onClick={() => agregar(sugerencia)}
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  {sugerencia}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
