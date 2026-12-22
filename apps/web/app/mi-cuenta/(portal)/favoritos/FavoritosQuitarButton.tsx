"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import type { ItemFavoritoTipo } from "@/lib/favoritosCliente";

export default function FavoritosQuitarButton({
  itemTipo,
  itemId,
}: {
  itemTipo: ItemFavoritoTipo;
  itemId: string;
}) {
  const router = useRouter();
  const [quitando, setQuitando] = useState(false);

  async function quitar() {
    setQuitando(true);
    try {
      const res = await fetch(`/api/mi-cuenta/favoritos/${itemTipo}/${encodeURIComponent(itemId)}`, {
        method: "DELETE",
      });
      if (res.ok) router.refresh();
    } finally {
      setQuitando(false);
    }
  }

  return (
    <button
      type="button"
      onClick={quitar}
      disabled={quitando}
      aria-label="Quitar de favoritos"
      className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-60"
    >
      <X size={16} />
    </button>
  );
}
