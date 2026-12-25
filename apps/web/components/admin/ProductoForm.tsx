"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { Producto } from "@/data/productos";
import type { CategoriaCatalogo } from "@/lib/catalogoCategoriasTypes";
import { aLista, aTexto } from "@/lib/especificaciones";

type Errores = Record<string, string[] | undefined>;

export default function ProductoForm({
  producto,
  categorias,
}: {
  producto?: Producto;
  categorias: CategoriaCatalogo[];
}) {
  const router = useRouter();
  const esEdicion = Boolean(producto);

  const [form, setForm] = useState({
    nombre: producto?.nombre ?? "",
    categoriaSlug: producto?.categoriaSlug ?? categorias[0]?.slug ?? "",
    descripcion: producto?.descripcion ?? "",
    especificaciones: aTexto(producto?.especificaciones ?? []),
    personalizacion: aTexto(producto?.personalizacion ?? []),
    colores: aTexto(producto?.colores ?? []),
    precioDesde: String(producto?.precioDesde ?? 0),
    precioOriginal: producto?.precioOriginal != null ? String(producto.precioOriginal) : "",
    descuentoPct: producto?.descuentoPct != null ? String(producto.descuentoPct) : "",
    descuentoVolumen: producto?.descuentoVolumen ?? "",
    plazoEstimado: producto?.plazoEstimado ?? "",
    pesoBaseGramos: producto?.pesoBaseGramos != null ? String(producto.pesoBaseGramos) : "",
  });
  const [imagenes, setImagenes] = useState<string[]>(producto?.imagenes ?? []);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function agregarFotos(files: FileList | null) {
    if (!files) return;
    const lecturas = Array.from(files).map(
      (file) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        }),
    );
    const dataUrls = await Promise.all(lecturas);
    setImagenes((prev) => [...prev, ...dataUrls]);
  }

  function quitarFoto(i: number) {
    setImagenes((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorGeneral(null);
    setErrores({});

    const payload = {
      ...form,
      precioDesde: Number(form.precioDesde),
      precioOriginal: form.precioOriginal.trim() ? Number(form.precioOriginal) : null,
      descuentoPct: form.descuentoPct.trim() ? Number(form.descuentoPct) : null,
      pesoBaseGramos: form.pesoBaseGramos.trim() ? Number(form.pesoBaseGramos) : null,
      especificaciones: aLista(form.especificaciones),
      personalizacion: aLista(form.personalizacion),
      colores: aLista(form.colores),
      imagenes,
    };

    try {
      const url = esEdicion ? `/api/admin/catalogo/${producto!.slug}` : "/api/admin/catalogo";
      const res = await fetch(url, {
        method: esEdicion ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.issues) setErrores(data.issues);
        else setErrorGeneral(data.error ?? "No pudimos guardar el producto.");
        return;
      }
      router.push("/admin/catalogo");
      router.refresh();
    } catch {
      setErrorGeneral("No pudimos guardar el producto. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  const campoError = (campo: string) => errores[campo]?.[0];

  return (
    <motion.form
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      onSubmit={enviar}
      className="mt-6 max-w-2xl space-y-4"
    >
      {errorGeneral && (
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {errorGeneral}
        </p>
      )}

      <label className="block text-sm font-medium">
        Nombre del producto
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.nombre}
          onChange={(e) => setForm({ ...form, nombre: e.target.value })}
        />
        {campoError("nombre") && <p className="mt-1 text-sm text-destructive">{campoError("nombre")}</p>}
      </label>

      <label className="block text-sm font-medium">
        Categoría
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.categoriaSlug}
          onChange={(e) => setForm({ ...form, categoriaSlug: e.target.value })}
        >
          {categorias.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.nombre}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        Descripción
        <textarea
          rows={3}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.descripcion}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
        />
        {campoError("descripcion") && <p className="mt-1 text-sm text-destructive">{campoError("descripcion")}</p>}
      </label>

      <label className="block text-sm font-medium">
        Fotos del producto
        <input
          type="file"
          accept="image/*"
          multiple
          className="mt-1 block w-full text-sm"
          onChange={(e) => agregarFotos(e.target.files)}
        />
        <span className="mt-1 block text-xs text-muted-foreground">
          Las fotos se guardan embebidas en el catálogo (demo). Pendiente integrar almacenamiento real de archivos.
        </span>
      </label>

      {imagenes.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {imagenes.map((img, i) => (
            <div key={i} className="relative h-20 w-20 overflow-hidden rounded-lg border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => quitarFoto(i)}
                className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs text-white"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-medium">
          Precio desde (CLP)
          <input
            type="number"
            min={0}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={form.precioDesde}
            onChange={(e) => setForm({ ...form, precioDesde: e.target.value })}
          />
          {campoError("precioDesde") && <p className="mt-1 text-sm text-destructive">{campoError("precioDesde")}</p>}
        </label>
        <label className="block text-sm font-medium">
          Plazo estimado
          <input
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={form.plazoEstimado}
            onChange={(e) => setForm({ ...form, plazoEstimado: e.target.value })}
          />
        </label>
      </div>

      <label className="block text-sm font-medium">
        Peso base de referencia (gramos, al 100% de escala)
        <input
          type="number"
          min={0}
          placeholder="Ej: 80"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.pesoBaseGramos}
          onChange={(e) => setForm({ ...form, pesoBaseGramos: e.target.value })}
        />
        <span className="mt-1 block text-xs text-muted-foreground">
          Habilita el precio estimado en vivo de la ficha de producto (color/escala/acabado). Déjalo vacío si
          no lo sabes: la ficha mostrará el precio desde sin estimación.
        </span>
      </label>

      <div className="grid grid-cols-2 gap-4 rounded-lg border border-border p-3">
        <label className="block text-sm font-medium">
          Precio original (opcional)
          <input
            type="number"
            min={0}
            placeholder="Ej: 10000"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={form.precioOriginal}
            onChange={(e) => setForm({ ...form, precioOriginal: e.target.value })}
          />
        </label>
        <label className="block text-sm font-medium">
          % de descuento (opcional)
          <input
            type="number"
            min={0}
            max={100}
            placeholder="Ej: 20"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={form.descuentoPct}
            onChange={(e) => setForm({ ...form, descuentoPct: e.target.value })}
          />
        </label>
        {Number(form.precioOriginal) > 0 && Number(form.descuentoPct) > 0 && (
          <p className="col-span-2 text-sm">
            Precio final: <span className="line-through text-muted-foreground">
              ${Number(form.precioOriginal).toLocaleString("es-CL")}
            </span>{" "}
            <span className="font-semibold text-accent">
              ${Math.round(Number(form.precioOriginal) * (1 - Number(form.descuentoPct) / 100)).toLocaleString("es-CL")}
            </span>{" "}
            <span className="text-xs text-muted-foreground">({form.descuentoPct}% dcto)</span>
          </p>
        )}
      </div>

      <label className="block text-sm font-medium">
        Descuento por volumen
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.descuentoVolumen}
          onChange={(e) => setForm({ ...form, descuentoVolumen: e.target.value })}
        />
      </label>

      <label className="block text-sm font-medium">
        Especificaciones (una por línea)
        <textarea
          rows={4}
          placeholder={"Diámetro 8 cm\nGrosor 0,5 cm\nPLA"}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.especificaciones}
          onChange={(e) => setForm({ ...form, especificaciones: e.target.value })}
        />
        <span className="mt-1 block text-xs text-muted-foreground">
          Una especificación por línea. Los decimales se pueden escribir con coma o con punto (ej. 0,5 cm o 0.5 cm).
        </span>
      </label>

      <label className="block text-sm font-medium">
        Opciones de personalización (una por línea)
        <textarea
          rows={3}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.personalizacion}
          onChange={(e) => setForm({ ...form, personalizacion: e.target.value })}
        />
      </label>

      <label className="block text-sm font-medium">
        Colores disponibles (uno por línea)
        <textarea
          rows={3}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.colores}
          onChange={(e) => setForm({ ...form, colores: e.target.value })}
        />
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Guardando..." : esEdicion ? "Guardar cambios" : "Crear producto"}
      </button>
    </motion.form>
  );
}
