"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export default function CopiarLinkTracking({ tokenTracking }: { tokenTracking: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    const url = `${window.location.origin}/pedido/${tokenTracking}`;
    await navigator.clipboard.writeText(url);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copiar}
      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground/90 hover:bg-surface-elevated"
    >
      {copiado ? <Check size={14} /> : <Copy size={14} />}
      {copiado ? "Link copiado" : "Copiar link de seguimiento"}
    </button>
  );
}
