"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useCart } from "@/components/carrito/CartContext";
import PlaceholderImage from "@/components/PlaceholderImage";
import type { DescuentoVolumen } from "@/lib/descuentosVolumen";

function calcularPctDescuento(cantidadTotal: number, tramos: DescuentoVolumen[]): number {
  const aplicables = tramos.filter((t) => t.activo && cantidadTotal >= t.cantidadMinima);
  if (aplicables.length === 0) return 0;
  return Math.max(...aplicables.map((t) => t.porcentaje));
}

export default function CarritoPage() {
  const router = useRouter();
  const { items, totalPrecio, actualizarCantidad, quitarItem, vaciarCarrito, listo } = useCart();
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tramos, setTramos] = useState<DescuentoVolumen[]>([]);

  useEffect(() => {
    fetch("/api/descuentos-volumen")
      .then((res) => res.json())
      .then((data: { tramos: DescuentoVolumen[] }) => setTramos(data.tramos ?? []))
      .catch(() => setTramos([]));
  }, []);

  const cantidadTotal = items.reduce((suma, item) => suma + item.cantidad, 0);
  const pctDescuento = calcularPctDescuento(cantidadTotal, tramos);
  const totalConDescuento = Math.round(totalPrecio * (1 - pctDescuento / 100));

  async function irAlPago() {
    setProcesando(true);
    setError(null);
    try {
      const res = await fetch("/api/tienda/comprar-carrito", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos procesar la compra.");
        return;
      }
      vaciarCarrito();
      router.push(`/mi-cuenta/pedidos/${data.pedido.id}/pago`);
    } catch {
      setError("No pudimos procesar la compra. Revisa tu conexión.");
    } finally {
      setProcesando(false);
    }
  }

  if (!listo) return null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="flex items-center gap-2 text-3xl font-bold sm:text-4xl">
        <ShoppingCart size={28} className="text-primary" />
        Tu carrito
      </h1>

      {items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-border p-8 text-center">
          <p className="text-muted-foreground">Tu carrito está vacío.</p>
          <Link
            href="/tienda"
            className="mt-4 inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
          >
            Ir a la tienda
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {items.map((item) => (
              <div
                key={item.productoId}
                className="flex items-center gap-4 rounded-xl border border-border bg-surface p-3"
              >
                {item.imagen ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imagen}
                    alt={item.nombre}
                    className="h-20 w-20 shrink-0 rounded-lg bg-background object-contain"
                  />
                ) : (
                  <PlaceholderImage seed={item.productoId} label={item.nombre} className="h-20 w-20 shrink-0 rounded-lg" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{item.nombre}</p>
                  <p className="text-sm text-primary">${item.precio.toLocaleString("es-CL")}</p>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-border px-2 py-1">
                  <button
                    type="button"
                    aria-label="Disminuir cantidad"
                    onClick={() => actualizarCantidad(item.productoId, item.cantidad - 1)}
                    disabled={item.cantidad <= 1}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:text-primary disabled:opacity-40"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{item.cantidad}</span>
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    onClick={() => actualizarCantidad(item.productoId, item.cantidad + 1)}
                    disabled={item.cantidad >= item.stockDisponible}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:text-primary disabled:opacity-40"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <p className="w-24 shrink-0 text-right font-semibold">
                  ${(item.precio * item.cantidad).toLocaleString("es-CL")}
                </p>
                <button
                  type="button"
                  aria-label="Eliminar del carrito"
                  onClick={() => quitarItem(item.productoId)}
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>

          <div className="h-fit rounded-xl border border-border bg-surface p-5">
            <h2 className="text-lg font-semibold">Resumen</h2>
            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>Subtotal</span>
              <span>${totalPrecio.toLocaleString("es-CL")}</span>
            </div>
            {pctDescuento > 0 && (
              <div className="mt-2 flex items-center justify-between text-sm font-semibold text-success">
                <span>Descuento por volumen (-{pctDescuento}%)</span>
                <span>-${(totalPrecio - totalConDescuento).toLocaleString("es-CL")}</span>
              </div>
            )}
            <div className="mt-2 flex items-center justify-between text-lg font-bold">
              <span>Total</span>
              <span className="text-primary">${totalConDescuento.toLocaleString("es-CL")}</span>
            </div>
            {pctDescuento === 0 && tramos.length > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                Agrega {Math.min(...tramos.map((t) => t.cantidadMinima)) - cantidadTotal > 0
                  ? Math.min(...tramos.map((t) => t.cantidadMinima)) - cantidadTotal
                  : 0}{" "}
                unidades más para desbloquear un descuento por volumen.
              </p>
            )}
            {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
            <button
              onClick={irAlPago}
              disabled={procesando}
              className="mt-5 w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
            >
              {procesando ? "Procesando..." : "Ir al pago"}
            </button>
            <button
              onClick={vaciarCarrito}
              className="mt-2 w-full rounded-full border border-border py-2 text-xs font-semibold text-muted-foreground hover:text-destructive"
            >
              Vaciar carrito
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
