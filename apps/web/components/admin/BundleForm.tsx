"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import type { Producto } from "@/lib/catalogo";
import type { ProductoTienda } from "@/lib/estadosTienda";
import { ESTADOS_BUNDLE, ETIQUETAS_ESTADO_BUNDLE, type Bundle } from "@/lib/estadosBundles";

type Errores = Record<string, string[] | undefined>;

type ItemForm = {
  productoTipo: "catalogo" | "tienda";
  productoId: string;
  productoNombre: string;
  precioUnitario: number;
  cantidad: number;
};

export default function BundleForm({
  bundle,
  productosCatalogo,
  productosTienda,
}: {
  bundle?: Bundle;
  productosCatalogo: Producto[];
  productosTienda: ProductoTienda[];
}) {
  const router = useRouter();
  const esEdicion = Boolean(bundle);

  const [form, setForm] = useState({
    nombre: bundle?.nombre ?? "",
    descripcion: bundle?.descripcion ?? "",
    precio: String(bundle?.precio ?? 0),
    estado: bundle?.estado ?? "DISPONIBLE",
    stock: String(bundle?.stock ?? 1),
  });
  const [imagen, setImagen] = useState<string | null>(bundle?.imagen ?? null);
  const [items, setItems] = useState<ItemForm[]>(
    bundle?.items.map((i) => ({ ...i })) ?? [],
  );
  const [seleccion, setSeleccion] = useState<string>("");
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const opciones = [
    ...productosCatalogo.map((p) => ({
      valor: `catalogo:${p.slug}`,
      tipo: "catalogo" as const,
      id: p.slug,
      nombre: p.nombre,
      precio: p.precioDesde,
      etiqueta: `${p.nombre} (catálogo) — $${p.precioDesde.toLocaleString("es-CL")}`,
    })),
    ...productosTienda.map((p) => ({
      valor: `tienda:${p.id}`,
      tipo: "tienda" as const,
      id: p.id,
      nombre: p.nombre,
      precio: p.precio,
      etiqueta: `${p.nombre} (tienda) — $${p.precio.toLocaleString("es-CL")}`,
    })),
  ];

  function agregarItem() {
    const opcion = opciones.find((o) => o.valor === seleccion);
    if (!opcion) return;
    if (items.some((i) => i.productoTipo === opcion.tipo && i.productoId === opcion.id)) return;
    setItems((prev) => [
      ...prev,
      {
        productoTipo: opcion.tipo,
        productoId: opcion.id,
        productoNombre: opcion.nombre,
        precioUnitario: opcion.precio,
        cantidad: 1,
      },
    ]);
    setSeleccion("");
  }

  function quitarItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function cambiarCantidad(index: number, cantidad: number) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, cantidad } : item)));
  }

  function elegirFoto(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImagen(reader.result as string);
    reader.readAsDataURL(file);
  }

  const precioNormal = items.reduce((suma, i) => suma + i.precioUnitario * i.cantidad, 0);
  const ahorro = Math.max(precioNormal - Number(form.precio), 0);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorGeneral(null);
    setErrores({});

    if (items.length < 2) {
      setErrorGeneral("Un pack debe incluir al menos 2 productos.");
      setEnviando(false);
      return;
    }

    const payload = {
      ...form,
      precio: Number(form.precio),
      stock: Number(form.stock),
      imagen,
      items: items.map((i) => ({
        productoTipo: i.productoTipo,
        productoId: i.productoId,
        cantidad: i.cantidad,
      })),
    };

    try {
      const url = esEdicion ? `/api/admin/bundles/${bundle!.id}` : "/api/admin/bundles";
      const res = await fetch(url, {
        method: esEdicion ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.issues) setErrores(data.issues);
        else setErrorGeneral(data.error ?? "No pudimos guardar el pack.");
        return;
      }
      router.push("/admin/bundles");
      router.refresh();
    } catch {
      setErrorGeneral("No pudimos guardar el pack. Revisa tu conexión.");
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
        Nombre del pack
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.nombre}
          onChange={(e) => setForm({ ...form, nombre: e.target.value })}
        />
        {campoError("nombre") && <p className="mt-1 text-sm text-destructive">{campoError("nombre")}</p>}
      </label>

      <label className="block text-sm font-medium">
        Descripción
        <textarea
          rows={3}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.descripcion}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
        />
      </label>

      <label className="block text-sm font-medium">
        Foto del pack
        <input type="file" accept="image/*" className="mt-1 block w-full text-sm" onChange={(e) => elegirFoto(e.target.files)} />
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

      <div className="rounded-lg border border-border p-4">
        <p className="text-sm font-medium">Productos incluidos (mínimo 2)</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <select
            value={seleccion}
            onChange={(e) => setSeleccion(e.target.value)}
            className="min-w-[240px] flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          >
            <option value="">Selecciona un producto...</option>
            {opciones.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.etiqueta}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={agregarItem}
            disabled={!seleccion}
            className="rounded-lg border border-primary/40 px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
          >
            + Agregar
          </button>
        </div>

        {items.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Todavía no has agregado productos.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {items.map((item, i) => (
              <li
                key={`${item.productoTipo}-${item.productoId}`}
                className="flex items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 text-sm"
              >
                <span className="truncate">
                  {item.productoNombre}{" "}
                  <span className="text-muted-foreground">(${item.precioUnitario.toLocaleString("es-CL")})</span>
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={item.cantidad}
                    onChange={(e) => cambiarCantidad(i, Math.max(1, Number(e.target.value)))}
                    className="w-16 rounded-lg border border-border bg-background px-2 py-1 text-sm outline-none focus:border-primary"
                  />
                  <button type="button" onClick={() => quitarItem(i)} className="text-destructive">
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-medium">
          Precio del pack (CLP)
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

      {precioNormal > 0 && (
        <p className="text-sm">
          Precio normal:{" "}
          <span className="line-through text-muted-foreground">${precioNormal.toLocaleString("es-CL")}</span>{" "}
          <span className="font-semibold text-accent">
            {ahorro > 0 ? `Ahorro de $${ahorro.toLocaleString("es-CL")}` : "Sin ahorro (revisa el precio)"}
          </span>
        </p>
      )}

      <label className="block text-sm font-medium">
        Disponibilidad
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.estado}
          onChange={(e) => setForm({ ...form, estado: e.target.value as Bundle["estado"] })}
        >
          {ESTADOS_BUNDLE.map((estado) => (
            <option key={estado} value={estado}>
              {ETIQUETAS_ESTADO_BUNDLE[estado]}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Guardando..." : esEdicion ? "Guardar cambios" : "Publicar pack"}
      </button>
    </motion.form>
  );
}
