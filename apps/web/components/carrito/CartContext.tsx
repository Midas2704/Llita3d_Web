"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

// Carrito de /tienda, persistido en localStorage (solo se crea un Pedido real
// al pagar, ver /carrito y POST /pedidos/compra-carrito). Si hay sesión de
// cliente (sesionClienteActiva, pasado desde el layout del servidor), el
// carrito también se guarda en el backend (GET/PUT /api/carrito) para
// sincronizarlo entre dispositivos: al montar con sesión activa se mergea el
// carrito local con el guardado en servidor, y desde ahí cada cambio se
// empuja al servidor además de a localStorage.
export type ItemCarrito = {
  productoId: string;
  nombre: string;
  precio: number;
  imagen: string | null;
  cantidad: number;
  stockDisponible: number;
};

type CartContextValue = {
  items: ItemCarrito[];
  totalItems: number;
  totalPrecio: number;
  agregarItem: (item: Omit<ItemCarrito, "cantidad"> & { cantidad?: number }) => void;
  actualizarCantidad: (productoId: string, cantidad: number) => void;
  quitarItem: (productoId: string) => void;
  vaciarCarrito: () => void;
  listo: boolean;
};

const CartContext = createContext<CartContextValue | null>(null);

const CLAVE_STORAGE = "llita3d_carrito";

function leerStorage(): ItemCarrito[] {
  if (typeof window === "undefined") return [];
  try {
    const crudo = window.localStorage.getItem(CLAVE_STORAGE);
    if (!crudo) return [];
    const datos = JSON.parse(crudo);
    return Array.isArray(datos) ? datos : [];
  } catch {
    return [];
  }
}

function mergearItems(local: ItemCarrito[], servidor: ItemCarrito[]): ItemCarrito[] {
  const resultado = local.map((item) => ({ ...item }));
  for (const itemServidor of servidor) {
    const existente = resultado.find((i) => i.productoId === itemServidor.productoId);
    if (existente) {
      existente.cantidad = Math.min(existente.cantidad + itemServidor.cantidad, existente.stockDisponible);
    } else {
      resultado.push({ ...itemServidor });
    }
  }
  return resultado;
}

export function CartProvider({
  children,
  sesionClienteActiva = false,
}: {
  children: React.ReactNode;
  sesionClienteActiva?: boolean;
}) {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [listo, setListo] = useState(false);
  // true solo una vez que el merge inicial con el servidor ya terminó: hasta
  // entonces no se debe pisar el carrito del servidor con un PUT prematuro
  // que todavía no incluye lo que haya en otros dispositivos.
  const sincronizadoConServidor = useRef(false);
  const sincronizandoConServidor = useRef(false);

  useEffect(() => {
    setItems(leerStorage());
    setListo(true);
  }, []);

  // Al iniciar sesión (o recargar ya logueado), mergea el carrito local con
  // el que haya guardado en servidor y deja el resultado como fuente de
  // verdad en ambos lados.
  useEffect(() => {
    if (!listo || !sesionClienteActiva || sincronizandoConServidor.current || sincronizadoConServidor.current) {
      return;
    }
    sincronizandoConServidor.current = true;

    (async () => {
      try {
        const response = await fetch("/api/carrito");
        const itemsServidor: ItemCarrito[] = response.ok ? await response.json() : [];
        setItems((prev) => mergearItems(prev, itemsServidor));
      } catch {
        // Sin conexión con el backend: el carrito sigue funcionando solo con
        // localStorage, se reintentará la sincronización en el próximo cambio.
      } finally {
        sincronizadoConServidor.current = true;
      }
    })();
  }, [listo, sesionClienteActiva]);

  useEffect(() => {
    if (!listo) return;
    window.localStorage.setItem(CLAVE_STORAGE, JSON.stringify(items));

    if (!sesionClienteActiva || !sincronizadoConServidor.current) return;
    fetch("/api/carrito", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })),
      }),
    }).catch(() => {
      // Igual que arriba: si falla, el carrito sigue siendo válido en
      // localStorage y se reintenta en el próximo cambio.
    });
  }, [items, listo, sesionClienteActiva]);

  // Sincroniza entre pestañas abiertas.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === CLAVE_STORAGE) setItems(leerStorage());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const agregarItem = useCallback<CartContextValue["agregarItem"]>((nuevo) => {
    setItems((prev) => {
      const existente = prev.find((i) => i.productoId === nuevo.productoId);
      const cantidadAAgregar = nuevo.cantidad ?? 1;
      if (existente) {
        const cantidad = Math.min(existente.cantidad + cantidadAAgregar, existente.stockDisponible);
        return prev.map((i) => (i.productoId === nuevo.productoId ? { ...i, cantidad } : i));
      }
      return [
        ...prev,
        {
          productoId: nuevo.productoId,
          nombre: nuevo.nombre,
          precio: nuevo.precio,
          imagen: nuevo.imagen,
          stockDisponible: nuevo.stockDisponible,
          cantidad: Math.min(cantidadAAgregar, nuevo.stockDisponible),
        },
      ];
    });
  }, []);

  const actualizarCantidad = useCallback((productoId: string, cantidad: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.productoId === productoId ? { ...i, cantidad: Math.max(1, Math.min(cantidad, i.stockDisponible)) } : i,
      ),
    );
  }, []);

  const quitarItem = useCallback((productoId: string) => {
    setItems((prev) => prev.filter((i) => i.productoId !== productoId));
  }, []);

  const vaciarCarrito = useCallback(() => setItems([]), []);

  const totalItems = useMemo(() => items.reduce((acc, i) => acc + i.cantidad, 0), [items]);
  const totalPrecio = useMemo(() => items.reduce((acc, i) => acc + i.precio * i.cantidad, 0), [items]);

  const value = useMemo(
    () => ({ items, totalItems, totalPrecio, agregarItem, actualizarCantidad, quitarItem, vaciarCarrito, listo }),
    [items, totalItems, totalPrecio, agregarItem, actualizarCantidad, quitarItem, vaciarCarrito, listo],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de <CartProvider>.");
  return ctx;
}
