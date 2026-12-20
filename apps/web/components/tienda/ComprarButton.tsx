"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { disponibilidadTienda, type ProductoTienda } from "@/lib/estadosTienda";

export default function ComprarButton({
  producto,
  sesionActiva,
}: {
  producto: ProductoTienda;
  sesionActiva: boolean;
}) {
  const router = useRouter();
  const [comprando, setComprando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const disp = disponibilidadTienda(producto);
  const disponible = disp === "INMEDIATA";

  async function comprar() {
    setComprando(true);
    setError(null);
    try {
      const res = await fetch("/api/tienda/comprar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productoId: producto.id, cantidad: 1 }),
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

  if (disp === "ENCARGO") {
    const nota = `Me interesa pedir por encargo: ${producto.nombre}.`;
    return (
      <Link
        href={`/cotizar?producto=otro&nota=${encodeURIComponent(nota)}`}
        className="mt-4 block w-full rounded-full border border-primary py-2 text-center text-sm font-semibold text-primary transition-transform hover:scale-105 hover:bg-primary/10"
      >
        Solicitar por encargo
      </Link>
    );
  }

  if (!sesionActiva) {
    return (
      <Link
        href="/mi-cuenta/login"
        className="mt-4 block w-full rounded-full bg-primary py-2 text-center text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
      >
        Inicia sesión para comprar
      </Link>
    );
  }

  return (
    <div className="mt-4">
      {error && <p className="mb-2 text-xs text-destructive">{error}</p>}
      <button
        onClick={comprar}
        disabled={comprando}
        className="w-full rounded-full bg-primary py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {comprando ? "Procesando..." : "Comprar ahora"}
      </button>
    </div>
  );
}
