"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Producto } from "@/data/productos";

type Errores = Record<string, string[] | undefined>;

export default function CotizarForm({ productos }: { productos: Producto[] }) {
  const searchParams = useSearchParams();
  const productoInicial = searchParams.get("producto") ?? "";

  const [paso, setPaso] = useState(1);
  const [enviando, setEnviando] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [referencia, setReferencia] = useState<string | null>(null);

  const [form, setForm] = useState({
    producto: productoInicial,
    cantidad: "",
    dimensiones: "",
    colores: "",
    fechaRequerida: "",
    observaciones: "",
    nombre: "",
    email: "",
    telefono: "",
  });

  function actualizar(campo: keyof typeof form, valor: string) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorGeneral(null);
    setErrores({});

    try {
      const res = await fetch("/api/cotizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.issues) {
          setErrores(data.issues);
          // Volver al primer paso con error
          setPaso(1);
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
      <div className="rounded-xl border border-green-200 bg-green-50 p-8 text-center dark:border-green-900 dark:bg-green-950">
        <h2 className="text-2xl font-bold text-green-800 dark:text-green-200">¡Solicitud recibida!</h2>
        <p className="mt-2 text-green-700 dark:text-green-300">
          Tu número de referencia es <span className="font-mono font-semibold">{referencia}</span>.
        </p>
        <p className="mt-2 text-sm text-green-700 dark:text-green-300">
          Te contactaremos pronto para confirmar los detalles. Esta solicitud no incluye precio ni
          plazo definitivo todavía.
        </p>
      </div>
    );
  }

  const campoError = (campo: string) => errores[campo]?.[0];

  return (
    <form onSubmit={enviar} className="space-y-8">
      {errorGeneral && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {errorGeneral}
        </p>
      )}

      {/* Paso 1: producto, cantidad, dimensiones y colores */}
      <fieldset className={paso === 1 ? "" : "hidden"}>
        <legend className="text-lg font-semibold">1. ¿Qué necesitas?</legend>

        <label className="mt-4 block text-sm font-medium">
          Producto o categoría
          <select
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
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
          {campoError("producto") && <p className="mt-1 text-sm text-red-600">{campoError("producto")}</p>}
        </label>

        <label className="mt-4 block text-sm font-medium">
          Cantidad de unidades
          <input
            type="number"
            min={1}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
            value={form.cantidad}
            onChange={(e) => actualizar("cantidad", e.target.value)}
          />
          {campoError("cantidad") && <p className="mt-1 text-sm text-red-600">{campoError("cantidad")}</p>}
        </label>

        <label className="mt-4 block text-sm font-medium">
          Dimensiones aproximadas (opcional)
          <input
            type="text"
            placeholder='Ej: 8 cm de diámetro'
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
            value={form.dimensiones}
            onChange={(e) => actualizar("dimensiones", e.target.value)}
          />
        </label>

        <label className="mt-4 block text-sm font-medium">
          Colores deseados
          <input
            type="text"
            placeholder="Ej: dorado y negro"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
            value={form.colores}
            onChange={(e) => actualizar("colores", e.target.value)}
          />
          {campoError("colores") && <p className="mt-1 text-sm text-red-600">{campoError("colores")}</p>}
        </label>

        <button
          type="button"
          onClick={() => setPaso(2)}
          className="mt-6 rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-700"
        >
          Continuar
        </button>
      </fieldset>

      {/* Paso 2: referencias, fecha y observaciones */}
      <fieldset className={paso === 2 ? "" : "hidden"}>
        <legend className="text-lg font-semibold">2. Detalles y referencias</legend>

        <label className="mt-4 block text-sm font-medium">
          Logo o imagen de referencia (opcional)
          <input
            type="file"
            accept="image/*,.pdf"
            className="mt-1 block w-full text-sm"
            onChange={() => {
              /* La carga de archivos se habilitará junto con el almacenamiento definitivo (E01). */
            }}
          />
          <span className="mt-1 block text-xs text-neutral-500">
            Por ahora puedes describir tu logo/imagen en observaciones; pronto podrás adjuntarlo aquí.
          </span>
        </label>

        <label className="mt-4 block text-sm font-medium">
          Fecha requerida de entrega (opcional)
          <input
            type="date"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
            value={form.fechaRequerida}
            onChange={(e) => actualizar("fechaRequerida", e.target.value)}
          />
        </label>

        <label className="mt-4 block text-sm font-medium">
          Observaciones (opcional)
          <textarea
            rows={4}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
            value={form.observaciones}
            onChange={(e) => actualizar("observaciones", e.target.value)}
          />
        </label>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => setPaso(1)}
            className="rounded-full border border-neutral-300 px-6 py-3 text-sm font-semibold dark:border-neutral-700"
          >
            Atrás
          </button>
          <button
            type="button"
            onClick={() => setPaso(3)}
            className="rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-700"
          >
            Continuar
          </button>
        </div>
      </fieldset>

      {/* Paso 3: datos de contacto y envío */}
      <fieldset className={paso === 3 ? "" : "hidden"}>
        <legend className="text-lg font-semibold">3. Tus datos de contacto</legend>

        <label className="mt-4 block text-sm font-medium">
          Nombre completo
          <input
            type="text"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
            value={form.nombre}
            onChange={(e) => actualizar("nombre", e.target.value)}
          />
          {campoError("nombre") && <p className="mt-1 text-sm text-red-600">{campoError("nombre")}</p>}
        </label>

        <label className="mt-4 block text-sm font-medium">
          Correo electrónico
          <input
            type="email"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
            value={form.email}
            onChange={(e) => actualizar("email", e.target.value)}
          />
          {campoError("email") && <p className="mt-1 text-sm text-red-600">{campoError("email")}</p>}
        </label>

        <label className="mt-4 block text-sm font-medium">
          Teléfono
          <input
            type="tel"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
            value={form.telefono}
            onChange={(e) => actualizar("telefono", e.target.value)}
          />
          {campoError("telefono") && <p className="mt-1 text-sm text-red-600">{campoError("telefono")}</p>}
        </label>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => setPaso(2)}
            className="rounded-full border border-neutral-300 px-6 py-3 text-sm font-semibold dark:border-neutral-700"
          >
            Atrás
          </button>
          <button
            type="submit"
            disabled={enviando}
            className="rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
          >
            {enviando ? "Enviando..." : "Enviar solicitud de cotización"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
