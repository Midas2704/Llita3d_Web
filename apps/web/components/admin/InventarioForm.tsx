"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MATERIALES_FILAMENTO, type MaterialFilamento } from "@/lib/estadosInventario";

export default function InventarioForm() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [color, setColor] = useState("");
  const [colorHex, setColorHex] = useState("#2563EB");
  const [marca, setMarca] = useState("");
  const [material, setMaterial] = useState<MaterialFilamento>("PLA");
  const [cantidadGramos, setCantidadGramos] = useState("1000");
  const [stockMinimoGramos, setStockMinimoGramos] = useState("300");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/inventario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          color,
          colorHex,
          marca,
          material,
          cantidadGramos: Number(cantidadGramos),
          stockMinimoGramos: Number(stockMinimoGramos),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos crear el ítem.");
        return;
      }
      router.push(`/admin/inventario/${data.item.id}`);
      router.refresh();
    } catch {
      setError("No pudimos crear el ítem. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-6 max-w-xl space-y-4 rounded-xl border border-border p-4">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Nombre
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej: PLA Dorado"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Color
          <div className="mt-1 flex items-center gap-2">
            <input
              type="color"
              className="h-10 w-12 shrink-0 rounded-lg border border-border bg-surface"
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              aria-label="Color de la bobina"
            />
            <input
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Ej: Dorado"
            />
          </div>
        </label>
        <label className="block text-sm font-medium">
          Marca
          <input
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={marca}
            onChange={(e) => setMarca(e.target.value)}
            placeholder="Ej: Bambu Lab"
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Material
          <select
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={material}
            onChange={(e) => setMaterial(e.target.value as MaterialFilamento)}
          >
            {MATERIALES_FILAMENTO.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Cantidad (gramos)
          <input
            type="number"
            min={0}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={cantidadGramos}
            onChange={(e) => setCantidadGramos(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Stock mínimo (gramos)
          <input
            type="number"
            min={0}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={stockMinimoGramos}
            onChange={(e) => setStockMinimoGramos(e.target.value)}
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Creando..." : "Crear filamento"}
      </button>
    </form>
  );
}
