"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import type { Producto } from "@/data/productos";

type Errores = Record<string, string[] | undefined>;

const TOTAL_PASOS = 3;

export default function CotizarForm({ productos }: { productos: Producto[] }) {
  const searchParams = useSearchParams();
  const productoInicial = searchParams.get("producto") ?? "";

  const [paso, setPaso] = useState(1);
  const [direccion, setDireccion] = useState(1);
  const [enviando, setEnviando] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [referencia, setReferencia] = useState<string | null>(null);

  // Cotizador asistido por IA: solo aparece si Jefa configuró OPENAI_API_KEY.
  const [iaDisponible, setIaDisponible] = useState(false);
  const [iaIntentosRestantes, setIaIntentosRestantes] = useState(3);
  const [iaAnalizando, setIaAnalizando] = useState(false);
  const [iaError, setIaError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/cotizar/ia")
      .then((res) => res.json())
      .then((data) => {
        setIaDisponible(Boolean(data.disponible));
        if (typeof data.intentosRestantes === "number") setIaIntentosRestantes(data.intentosRestantes);
      })
      .catch(() => setIaDisponible(false));
  }, []);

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
    analisisIA: "",
  });

  async function analizarImagenConIA(archivo: File) {
    setIaError(null);
    setIaAnalizando(true);
    try {
      const imagen = await new Promise<string>((resolve, reject) => {
        const lector = new FileReader();
        lector.onload = () => resolve(String(lector.result));
        lector.onerror = () => reject(new Error("No pudimos leer la imagen."));
        lector.readAsDataURL(archivo);
      });

      const res = await fetch("/api/cotizar/ia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imagen }),
      });
      const data = await res.json();

      if (!res.ok) {
        setIaError(data.error ?? "No pudimos analizar la imagen.");
        return;
      }

      actualizar("analisisIA", data.resultado);
      if (typeof data.intentosRestantes === "number") setIaIntentosRestantes(data.intentosRestantes);
    } catch {
      setIaError("No pudimos analizar la imagen. Intenta nuevamente.");
    } finally {
      setIaAnalizando(false);
    }
  }

  function irA(nuevoPaso: number) {
    setDireccion(nuevoPaso > paso ? 1 : -1);
    setPaso(nuevoPaso);
  }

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
          irA(1);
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
        <h2 className="text-2xl font-bold text-success">¡Solicitud recibida!</h2>
        <p className="mt-2 text-success">
          Tu número de referencia es <span className="font-mono font-semibold">{referencia}</span>.
        </p>
        <p className="mt-2 text-sm text-success">
          Te contactaremos pronto para confirmar los detalles. Esta solicitud no incluye precio ni
          plazo definitivo todavía.
        </p>
      </motion.div>
    );
  }

  const campoError = (campo: string) => errores[campo]?.[0];

  const variantesPaso = {
    enter: (dir: number) => ({ opacity: 0, x: dir * 24 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir * -24 }),
  };

  return (
    <form onSubmit={enviar} className="space-y-8">
      {/* Indicador de progreso */}
      <div className="flex items-center gap-2">
        {Array.from({ length: TOTAL_PASOS }).map((_, i) => (
          <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-elevated">
            <motion.div
              className="h-full bg-primary"
              initial={false}
              animate={{ width: paso > i ? "100%" : "0%" }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </div>
        ))}
      </div>

      {errorGeneral && (
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {errorGeneral}
        </p>
      )}

      <AnimatePresence mode="wait" custom={direccion} initial={false}>
        {paso === 1 && (
          <motion.fieldset
            key="paso-1"
            custom={direccion}
            variants={variantesPaso}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <legend className="text-lg font-semibold">1. ¿Qué necesitas?</legend>

            <label className="mt-4 block text-sm font-medium">
              Producto o categoría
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

            <label className="mt-4 block text-sm font-medium">
              Cantidad de unidades
              <input
                type="number"
                min={1}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={form.cantidad}
                onChange={(e) => actualizar("cantidad", e.target.value)}
              />
              {campoError("cantidad") && <p className="mt-1 text-sm text-destructive">{campoError("cantidad")}</p>}
            </label>

            <label className="mt-4 block text-sm font-medium">
              Dimensiones aproximadas (opcional)
              <input
                type="text"
                placeholder='Ej: 8 cm de diámetro'
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={form.dimensiones}
                onChange={(e) => actualizar("dimensiones", e.target.value)}
              />
            </label>

            <label className="mt-4 block text-sm font-medium">
              Colores deseados
              <input
                type="text"
                placeholder="Ej: dorado y negro"
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={form.colores}
                onChange={(e) => actualizar("colores", e.target.value)}
              />
              {campoError("colores") && <p className="mt-1 text-sm text-destructive">{campoError("colores")}</p>}
            </label>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => irA(2)}
              className="mt-6 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Continuar
            </motion.button>
          </motion.fieldset>
        )}

        {paso === 2 && (
          <motion.fieldset
            key="paso-2"
            custom={direccion}
            variants={variantesPaso}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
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
              <span className="mt-1 block text-xs text-muted-foreground">
                Por ahora puedes describir tu logo/imagen en observaciones; pronto podrás adjuntarlo aquí.
              </span>
            </label>

            {iaDisponible && (
              <div className="mt-4 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3">
                <p className="text-sm font-medium">Analizar foto de la pieza con IA (opcional, beta)</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Sube una foto y te sugerimos material y complejidad aproximados. Es solo una referencia,
                  no reemplaza la cotización final. Tienes {iaIntentosRestantes} intento(s) disponibles.
                </p>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={iaAnalizando || iaIntentosRestantes <= 0}
                  className="mt-2 block w-full text-sm disabled:opacity-60"
                  onChange={(e) => {
                    const archivo = e.target.files?.[0];
                    if (archivo) void analizarImagenConIA(archivo);
                  }}
                />
                {iaAnalizando && <p className="mt-2 text-xs text-primary">Analizando imagen...</p>}
                {iaError && <p className="mt-2 text-xs text-destructive">{iaError}</p>}
                {form.analisisIA && (
                  <p className="mt-2 rounded-md bg-surface p-2 text-xs text-foreground/90">{form.analisisIA}</p>
                )}
              </div>
            )}

            <label className="mt-4 block text-sm font-medium">
              Fecha requerida de entrega (opcional)
              <input
                type="date"
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={form.fechaRequerida}
                onChange={(e) => actualizar("fechaRequerida", e.target.value)}
              />
            </label>

            <label className="mt-4 block text-sm font-medium">
              Observaciones (opcional)
              <textarea
                rows={4}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={form.observaciones}
                onChange={(e) => actualizar("observaciones", e.target.value)}
              />
            </label>

            <div className="mt-6 flex gap-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => irA(1)}
                className="rounded-full border border-border px-6 py-3 text-sm font-semibold"
              >
                Atrás
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => irA(3)}
                className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                Continuar
              </motion.button>
            </div>
          </motion.fieldset>
        )}

        {paso === 3 && (
          <motion.fieldset
            key="paso-3"
            custom={direccion}
            variants={variantesPaso}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <legend className="text-lg font-semibold">3. Tus datos de contacto</legend>

            <label className="mt-4 block text-sm font-medium">
              Nombre completo
              <input
                type="text"
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={form.nombre}
                onChange={(e) => actualizar("nombre", e.target.value)}
              />
              {campoError("nombre") && <p className="mt-1 text-sm text-destructive">{campoError("nombre")}</p>}
            </label>

            <label className="mt-4 block text-sm font-medium">
              Correo electrónico
              <input
                type="email"
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={form.email}
                onChange={(e) => actualizar("email", e.target.value)}
              />
              {campoError("email") && <p className="mt-1 text-sm text-destructive">{campoError("email")}</p>}
            </label>

            <label className="mt-4 block text-sm font-medium">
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
                Te escribiremos por WhatsApp a este número con tu cotización y los datos para pagar por
                transferencia.
              </span>
              {campoError("telefono") && <p className="mt-1 text-sm text-destructive">{campoError("telefono")}</p>}
            </label>

            <div className="mt-6 flex gap-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => irA(2)}
                className="rounded-full border border-border px-6 py-3 text-sm font-semibold"
              >
                Atrás
              </motion.button>
              <motion.button
                type="submit"
                disabled={enviando}
                whileHover={{ scale: enviando ? 1 : 1.03 }}
                whileTap={{ scale: enviando ? 1 : 0.97 }}
                className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {enviando ? "Enviando..." : "Enviar solicitud de cotización"}
              </motion.button>
            </div>
          </motion.fieldset>
        )}
      </AnimatePresence>
    </form>
  );
}
