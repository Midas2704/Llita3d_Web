"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import type { ItemFavoritoTipo } from "@/lib/favoritosCliente";

export default function FavoritoButton({
  itemTipo,
  itemId,
  inicial,
  autenticado,
  className,
}: {
  itemTipo: ItemFavoritoTipo;
  itemId: string;
  inicial: boolean;
  autenticado: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [favorito, setFavorito] = useState(inicial);
  const [cargando, setCargando] = useState(false);

  async function alternar(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!autenticado) {
      router.push("/mi-cuenta/login");
      return;
    }
    if (cargando) return;
    setCargando(true);
    const nuevoValor = !favorito;
    setFavorito(nuevoValor);
    try {
      if (nuevoValor) {
        const res = await fetch("/api/mi-cuenta/favoritos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemTipo, itemId }),
        });
        if (!res.ok) throw new Error();
      } else {
        const res = await fetch(`/api/mi-cuenta/favoritos/${itemTipo}/${encodeURIComponent(itemId)}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error();
      }
    } catch {
      setFavorito(!nuevoValor);
    } finally {
      setCargando(false);
    }
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={favorito ? "Quitar de favoritos" : "Agregar a favoritos"}
      aria-pressed={favorito}
      disabled={cargando}
      className={
        className ??
        "rounded-full bg-background/80 p-2 text-primary shadow-sm backdrop-blur transition-transform hover:scale-110 disabled:opacity-60"
      }
    >
      <Heart size={18} fill={favorito ? "currentColor" : "none"} strokeWidth={1.75} />
    </button>
  );
}
