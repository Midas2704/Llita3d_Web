"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { Producto } from "@/lib/catalogo";

type Errores = Record<string, string[] | undefined>;

export default function CotizarGrupoForm({ productos }: { productos: Producto[] }) {
  const [enviando, setEnviando] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [referencia, setReferencia] = useState<string | null>(null);
  const [archivoNombre, setArchivoNombre] = useState("");

  const [form, setForm] = useState({
    nombreEvento: "",
    fechaEvento: "",
    clubNombre: "",
    producto: "",
    cantidadEstimada: "",
    personalizaciones: "",
    archivoPersonalizaciones: "",
    archivoPersonalizacionesNombre: "",
    notas: "",
    nombre: "",
    email: "",
    telefono: "",
  });

  const productoSeleccionado = productos.find((p) => p.slug === form.producto);

  function actualizar(campo: keyof typeof form, valor: string) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  function manejarArchivo(archivo: File | undefined) {
    if (!archivo) return;
    setArchivoNombre(archivo.name);
    const lector = new FileReader();
    lector.onload = () => {
      actualizar("archivoPersonalizaciones", String(lector.result));
      actualizar("archivoPersonalizacionesNombre", archivo.name);
    };
    lector.readAsDataURL(archivo);
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorGeneral(null);
    setErrores({});

    try {
      const res = await fetch("/api/cotizar/grupo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.issues) {
          setErrores(data.issues);
        } else {
          setErrorGeneral(data.error ?? "No pudimos enviar tu solicitud. Intenta nuevamente.");
        }
        return;
      }

      setReferencia(data.referencia);
    } catch {
      setErrorGeneral("No pudimos enviar tu solicitud. Revisa tu conexión e intenta nuevamente.");
    } finally {
      setEnviando(false);
    }
  }

  if (referencia) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="rounded-xl border border-success/30 bg-success/10 p-8 text-center"
      >
        <h2 className="text-2xl font-bold text-success">¡Solicitud grupal recibida!</h2>
        <p className="mt-2 text-success">
          Tu número de referencia es <span className="font-mono font-semibold">{referencia}</span>.
        </p>
        <p className="mt-2 text-sm text-success">
          Te contactaremos pronto para coordinar los detalles del pedido grupal. Esta solicitud no
          incluye precio ni plazo definitivo todavía.
        </p>
      </motion.div>
    );
  }

  const campoError = (campo: string) => errores[campo]?.[0];

  return (
    <form onSubmit={enviar} className="space-y-6">
      {errorGeneral && (
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{errorGeneral}</p>
      )}

      <label className="block text-sm font-medium">
        Nombre del evento u ocasión
        <input
          type="text"
          placeholder="Ej: Campeonato Regional Sub-15"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.nombreEvento}
          onChange={(e) => actualizar("nombreEvento", e.target.value)}
        />
        {campoError("nombreEvento") && (
          <p className="mt-1 text-sm text-destructive">{campoError("nombreEvento")}</p>
        )}
      </label>

      <label className="block text-sm font-medium">
        Fecha del evento (deadline de entrega)
        <input
          type="date"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.fechaEvento}
          onChange={(e) => actualizar("fechaEvento", e.target.value)}
        />
        {campoError("fechaEvento") && (
          <p className="mt-1 text-sm text-destructive">{campoError("fechaEvento")}</p>
        )}
      </label>

      <label className="block text-sm font-medium">
        Nombre del club u organización
        <input
          type="text"
          placeholder="Ej: Club Deportivo Los Andes"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.clubNombre}
          onChange={(e) => actualizar("clubNombre", e.target.value)}
        />
        {campoError("clubNombre") && (
          <p className="mt-1 text-sm text-destructive">{campoError("clubNombre")}</p>
        )}
      </label>

      <label className="block text-sm font-medium">
        Producto base
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.producto}
          onChange={(e) => actualizar("producto", e.target.value)}
        >
          <option value="">Selecciona una opción</option>
          {productos.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.nombre}
            </option>
          ))}
          <option value="otro">Otro / no estoy seguro</option>
        </select>
        {campoError("producto") && <p className="mt-1 text-sm text-destructive">{campoError("producto")}</p>}
      </label>

      <label className="block text-sm font-medium">
        Cantidad estimada de unidades
        <input
          type="number"
          min={1}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.cantidadEstimada}
          onChange={(e) => actualizar("cantidadEstimada", e.target.value)}
        />
        {productoSeleccionado?.descuentoVolumen && (
          <span className="mt-1 block text-xs text-muted-foreground">
            Descuento por volumen de este producto: {productoSeleccionado.descuentoVolumen}
          </span>
        )}
        {campoError("cantidadEstimada") && (
          <p className="mt-1 text-sm text-destructive">{campoError("cantidadEstimada")}</p>
        )}
      </label>

      <label className="block text-sm font-medium">
        Lista de grabados o personalizaciones (opcional)
        <textarea
          rows={4}
          placeholder="Escribe los nombres/números uno por línea, o adjunta un archivo abajo."
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.personalizaciones}
          onChange={(e) => actualizar("personalizaciones", e.target.value)}
        />
      </label>

      <label className="block text-sm font-medium">
        Archivo con la lista de nombres (Excel/CSV, opcional)
        <input
          type="file"
          accept=".csv,.xls,.xlsx"
          className="mt-1 block w-full text-sm"
          onChange={(e) => manejarArchivo(e.target.files?.[0])}
        />
        {archivoNombre && (
          <span className="mt-1 block text-xs text-muted-foreground">Archivo adjunto: {archivoNombre}</span>
        )}
      </label>

      <label className="block text-sm font-medium">
        Notas adicionales (opcional)
        <textarea
          rows={3}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.notas}
          onChange={(e) => actualizar("notas", e.target.value)}
        />
      </label>

      <div className="h-px bg-border" />

      <label className="block text-sm font-medium">
        Nombre completo
        <input
          type="text"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.nombre}
          onChange={(e) => actualizar("nombre", e.target.value)}
        />
        {campoError("nombre") && <p className="mt-1 text-sm text-destructive">{campoError("nombre")}</p>}
      </label>

      <label className="block text-sm font-medium">
        Correo electrónico
        <input
          type="email"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.email}
          onChange={(e) => actualizar("email", e.target.value)}
        />
        {campoError("email") && <p className="mt-1 text-sm text-destructive">{campoError("email")}</p>}
      </label>

      <label className="block text-sm font-medium">
        Teléfono (obligatorio)
        <input
          type="tel"
          required
          minLength={6}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.telefono}
          onChange={(e) => actualizar("telefono", e.target.value)}
        />
        <span className="mt-1 block text-xs text-muted-foreground">
          Te escribiremos por WhatsApp a este número con la cotización grupal.
        </span>
        {campoError("telefono") && <p className="mt-1 text-sm text-destructive">{campoError("telefono")}</p>}
      </label>

      <motion.button
        type="submit"
        disabled={enviando}
        whileHover={{ scale: enviando ? 1 : 1.03 }}
        whileTap={{ scale: enviando ? 1 : 0.97 }}
        className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Enviando..." : "Enviar cotización grupal"}
      </motion.button>
    </form>
  );
}
