"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { disponibilidadTienda, type ProductoTienda } from "@/lib/estadosTienda";
import { useCart } from "@/components/carrito/CartContext";

export default function ComprarButton({
  producto,
  sesionActiva,
}: {
  producto: ProductoTienda;
  sesionActiva: boolean;
}) {
  const router = useRouter();
  const { agregarItem } = useCart();
  const [comprando, setComprando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agregado, setAgregado] = useState(false);

  const disp = disponibilidadTienda(producto);

  function agregarAlCarrito() {
    agregarItem({
      productoId: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagen,
      stockDisponible: producto.stock,
    });
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1500);
  }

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

  return (
    <div className="mt-4 space-y-2">
      {error && <p className="text-xs text-destructive">{error}</p>}
      <button
        onClick={agregarAlCarrito}
        className="flex w-full items-center justify-center gap-2 rounded-full border border-primary/40 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
      >
        <ShoppingCart size={16} />
        {agregado ? "¡Agregado!" : "Agregar al carrito"}
      </button>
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
