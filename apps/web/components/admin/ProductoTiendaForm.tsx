"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { CategoriaCatalogo } from "@/lib/catalogoCategoriasTypes";
import { ESTADOS_PRODUCTO_TIENDA, ETIQUETAS_ESTADO_TIENDA, type ProductoTienda } from "@/lib/estadosTienda";

type Errores = Record<string, string[] | undefined>;

export default function ProductoTiendaForm({
  producto,
  categorias,
}: {
  producto?: ProductoTienda;
  categorias: CategoriaCatalogo[];
}) {
  const router = useRouter();
  const esEdicion = Boolean(producto);

  const [form, setForm] = useState({
    nombre: producto?.nombre ?? "",
    categoriaSlug: producto?.categoriaSlug ?? categorias[0]?.slug ?? "",
    descripcion: producto?.descripcion ?? "",
    precio: String(producto?.precio ?? 0),
    precioOriginal: producto?.precioOriginal != null ? String(producto.precioOriginal) : "",
    descuentoPct: producto?.descuentoPct != null ? String(producto.descuentoPct) : "",
    estado: producto?.estado ?? "DISPONIBLE",
    stock: String(producto?.stock ?? 1),
    tiempoEntrega: producto?.tiempoEntrega ?? "",
  });
  const [imagen, setImagen] = useState<string | null>(producto?.imagen ?? null);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function elegirFoto(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImagen(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorGeneral(null);
    setErrores({});

    const payload = {
      ...form,
      precio: Number(form.precio),
      precioOriginal: form.precioOriginal.trim() ? Number(form.precioOriginal) : null,
      descuentoPct: form.descuentoPct.trim() ? Number(form.descuentoPct) : null,
      imagen,
      tiempoEntrega: form.tiempoEntrega.trim() || null,
    };

    try {
      const url = esEdicion ? `/api/admin/tienda/${producto!.id}` : "/api/admin/tienda";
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
      router.push("/admin/tienda");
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
      {errorGeneral && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{errorGeneral}</p>}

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
        {campoError("descripcion") && (
          <p className="mt-1 text-sm text-destructive">{campoError("descripcion")}</p>
        )}
      </label>

      <label className="block text-sm font-medium">
        Foto del producto
        <input type="file" accept="image/*" className="mt-1 block w-full text-sm" onChange={(e) => elegirFoto(e.target.files)} />
        <span className="mt-1 block text-xs text-muted-foreground">
          La foto se guarda embebida (demo). Pendiente integrar almacenamiento real de archivos.
        </span>
      </label>

      {imagen && (
        <div className="relative h-24 w-24 overflow-hidden rounded-lg border border-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imagen} alt="" className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={() => setImagen(null)}
            className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs text-white"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-medium">
          Precio (CLP)
          <input
            type="number"
            min={1}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={form.precio}
            onChange={(e) => setForm({ ...form, precio: e.target.value })}
          />
          {campoError("precio") && <p className="mt-1 text-sm text-destructive">{campoError("precio")}</p>}
        </label>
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
      </div>

      <div className="grid grid-cols-2 gap-4">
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
        <label className="block text-sm font-medium">
          Stock
          <input
            type="number"
            min={0}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
          />
          {campoError("stock") && <p className="mt-1 text-sm text-destructive">{campoError("stock")}</p>}
        </label>
      </div>

      {Number(form.precioOriginal) > 0 && Number(form.descuentoPct) > 0 && (
        <p className="text-sm">
          Precio final: <span className="line-through text-muted-foreground">
            ${Number(form.precioOriginal).toLocaleString("es-CL")}
          </span>{" "}
          <span className="font-semibold text-accent">
            ${Math.round(Number(form.precioOriginal) * (1 - Number(form.descuentoPct) / 100)).toLocaleString("es-CL")}
          </span>{" "}
          <span className="text-xs text-muted-foreground">({form.descuentoPct}% dcto)</span>
        </p>
      )}

      <label className="block text-sm font-medium">
        Tiempo estimado de entrega (opcional)
        <input
          type="text"
          placeholder="Ej: 3-5 días hábiles"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.tiempoEntrega}
          onChange={(e) => setForm({ ...form, tiempoEntrega: e.target.value })}
        />
        {campoError("tiempoEntrega") && (
          <p className="mt-1 text-sm text-destructive">{campoError("tiempoEntrega")}</p>
        )}
      </label>

      <label className="block text-sm font-medium">
        Disponibilidad
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.estado}
          onChange={(e) => setForm({ ...form, estado: e.target.value as ProductoTienda["estado"] })}
        >
          {ESTADOS_PRODUCTO_TIENDA.map((estado) => (
            <option key={estado} value={estado}>
              {ETIQUETAS_ESTADO_TIENDA[estado]}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Guardando..." : esEdicion ? "Guardar cambios" : "Publicar en la tienda"}
      </button>
    </motion.form>
  );
}
