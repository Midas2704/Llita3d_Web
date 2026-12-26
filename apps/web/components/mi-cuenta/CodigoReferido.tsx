"use client";

import { useState } from "react";
import type { MisReferidos } from "@/lib/clientes";

export default function CodigoReferido({ datos }: { datos: MisReferidos }) {
  const [copiado, setCopiado] = useState(false);
  const codigo = datos.codigoReferido;
  const link = codigo && typeof window !== "undefined" ? `${window.location.origin}/mi-cuenta/registro?ref=${codigo}` : "";

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Sin acceso al portapapeles (navegador antiguo, http sin TLS, etc.):
      // el código igual queda visible para copiarlo a mano.
    }
  }

  if (!codigo) return null;

  return (
    <div className="mt-10 rounded-xl border border-border bg-surface p-6">
      <h2 className="text-lg font-semibold">Mi código de referido</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Comparte tu código con amigos y familia. En su primera compra ganan 5% de descuento.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="rounded-lg bg-primary/10 px-4 py-2 font-mono text-lg font-semibold text-primary">
          {codigo}
        </span>
        <button
          type="button"
          onClick={() => void copiar(codigo)}
          className="rounded-full border border-border px-4 py-2 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
        >
          {copiado ? "¡Copiado!" : "Copiar código"}
        </button>
        {link && (
          <button
            type="button"
            onClick={() => void copiar(link)}
            className="rounded-full border border-border px-4 py-2 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
          >
            Copiar link para compartir
          </button>
        )}
      </div>

      <div className="mt-6">
        <p className="text-sm font-medium">
          {datos.referidos.length === 0
            ? "Todavía no tienes referidos."
            : `Tienes ${datos.referidos.length} referido(s), ${datos.descuentosAplicados} con descuento ya aplicado.`}
        </p>

        {datos.referidos.length > 0 && (
          <ul className="mt-3 space-y-2">
            {datos.referidos.map((r) => (
              <li
                key={r.email}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
              >
                <span>{r.nombre}</span>
                <span
                  className={
                    r.descuentoAplicado
                      ? "rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success"
                      : "rounded-full bg-surface-elevated px-2 py-0.5 text-xs font-semibold text-muted-foreground"
                  }
                >
                  {r.descuentoAplicado ? "Descuento aplicado" : "Sin comprar todavía"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
