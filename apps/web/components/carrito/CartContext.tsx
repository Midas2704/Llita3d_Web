"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// Carrito de /tienda, persistido en localStorage (sin backend propio: solo se
// crea un Pedido real al pagar, ver /carrito y POST /pedidos/compra-carrito).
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

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    setItems(leerStorage());
    setListo(true);
  }, []);

  useEffect(() => {
    if (!listo) return;
    window.localStorage.setItem(CLAVE_STORAGE, JSON.stringify(items));
  }, [items, listo]);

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
