"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Award, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useCart } from "@/components/carrito/CartContext";
import PlaceholderImage from "@/components/PlaceholderImage";

export default function CarritoPage() {
  const router = useRouter();
  const { items, totalPrecio, actualizarCantidad, quitarItem, vaciarCarrito, listo } = useCart();
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [descuento, setDescuento] = useState<{ pct: number; tierNombre: string | null } | null>(null);

  useEffect(() => {
    fetch("/api/mi-cuenta/descuento")
      .then((r) => r.json())
      .then((d) => setDescuento({ pct: d.descuentoEfectivoPct ?? 0, tierNombre: d.tierNombre ?? null }))
      .catch(() => setDescuento(null));
  }, []);

  // Programa de puntos: el cliente puede canjear su saldo disponible como
  // descuento (ver app.api.v1.puntos en apps/api). valorPuntoClp viene de la
  // config pública; saldoPuntos, de la sesión del cliente (0 si no hay sesión
  // o todavía no acumula nada).
  const [valorPuntoClp, setValorPuntoClp] = useState(0);
  const [saldoPuntos, setSaldoPuntos] = useState(0);
  const [puntosACanjear, setPuntosACanjear] = useState(0);

  useEffect(() => {
    fetch("/api/puntos/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setValorPuntoClp(data.valorPuntoClp))
      .catch(() => undefined);
    fetch("/api/puntos/mios")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setSaldoPuntos(data.saldo))
      .catch(() => undefined);
  }, []);

  const totalConDescuentoClub = Math.round(totalPrecio * (1 - (descuento?.pct ?? 0) / 100));
  const maximoCanjeable =
    valorPuntoClp > 0 ? Math.min(saldoPuntos, Math.floor(totalConDescuentoClub / valorPuntoClp)) : 0;
  const descuentoPuntos = puntosACanjear * valorPuntoClp;
  const totalConDescuento = Math.max(0, totalConDescuentoClub - descuentoPuntos);

  async function irAlPago() {
    setProcesando(true);
    setError(null);
    try {
      const res = await fetch("/api/tienda/comprar-carrito", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })),
          puntosACanjear: puntosACanjear || undefined,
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
            {!!descuento?.pct && descuento.pct > 0 && (
              <div className="mt-2 flex items-center justify-between text-sm font-medium text-success">
                <span>{descuento.tierNombre ? `Descuento Club ${descuento.tierNombre}` : "Descuento especial"}</span>
                <span>-{descuento.pct}%</span>
              </div>
            )}

            {maximoCanjeable > 0 && (
              <div className="mt-4 rounded-lg border border-border bg-background p-3">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Award size={16} className="text-primary" />
                  Usar puntos ({saldoPuntos.toLocaleString("es-CL")} disponibles)
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={maximoCanjeable}
                    value={puntosACanjear}
                    onChange={(e) => setPuntosACanjear(Number(e.target.value))}
                    className="flex-1"
                  />
                  <input
                    type="number"
                    min={0}
                    max={maximoCanjeable}
                    value={puntosACanjear}
                    onChange={(e) =>
                      setPuntosACanjear(Math.max(0, Math.min(maximoCanjeable, Number(e.target.value) || 0)))
                    }
                    className="w-20 rounded-lg border border-border bg-surface px-2 py-1 text-right text-sm outline-none focus:border-primary"
                  />
                </div>
                {puntosACanjear > 0 && (
                  <p className="mt-1 text-xs text-primary">
                    -${descuentoPuntos.toLocaleString("es-CL")} de descuento
                  </p>
                )}
              </div>
            )}

            <div className="mt-2 flex items-center justify-between text-lg font-bold">
              <span>Total</span>
              <span className="text-primary">${totalConDescuento.toLocaleString("es-CL")}</span>
            </div>
            {!!descuento?.pct && descuento.pct > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">Tu descuento se aplica automáticamente al pagar.</p>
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
