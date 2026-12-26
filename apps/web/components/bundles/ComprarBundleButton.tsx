"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { disponibilidadTienda } from "@/lib/estadosTienda";
import type { Bundle } from "@/lib/estadosBundles";

export default function ComprarBundleButton({
  bundle,
  sesionActiva,
}: {
  bundle: Bundle;
  sesionActiva: boolean;
}) {
  const router = useRouter();
  const [comprando, setComprando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const disp = disponibilidadTienda(bundle);

  async function comprar() {
    setComprando(true);
    setError(null);
    try {
      const res = await fetch("/api/bundles/comprar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bundleId: bundle.id, cantidad: 1 }),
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

  if (disp === "SIN_STOCK") {
    return (
      <button
        disabled
        className="mt-4 w-full rounded-full border border-border py-2 text-sm font-semibold text-muted-foreground"
      >
        Sin stock
      </button>
    );
  }

  return (
    <div className="mt-4 space-y-2">
      {error && <p className="text-xs text-destructive">{error}</p>}
      {!sesionActiva ? (
        <Link
          href="/mi-cuenta/login"
          className="block w-full rounded-full bg-primary py-2 text-center text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
        >
          Inicia sesión para comprar
        </Link>
      ) : (
        <button
          onClick={comprar}
          disabled={comprando}
          className="w-full rounded-full bg-primary py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
        >
          {comprando ? "Procesando..." : "Comprar ahora"}
        </button>
      )}
    </div>
  );
}
