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
  // Prellenado desde /tienda al solicitar por encargo un producto puntual.
  const notaInicial = searchParams.get("nota") ?? "";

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

  // Generador de diseño con IA: dos caminos opcionales que no cotizan precio
  // ni plazo, solo adelantan parte del diseño gráfico para la solicitud.
  const [iaDisenoDisponible, setIaDisenoDisponible] = useState(false);
  const [iaDisenoIntentosRestantes, setIaDisenoIntentosRestantes] = useState(3);
  const [iaDisenoCamino, setIaDisenoCamino] = useState<"crear" | "transformar" | null>(null);
  const [iaDisenoGenerando, setIaDisenoGenerando] = useState(false);
  const [iaDisenoError, setIaDisenoError] = useState<string | null>(null);
  const [descripcionDiseno, setDescripcionDiseno] = useState("");
  const [coloresDiseno, setColoresDiseno] = useState("");
  const [logoDiseno, setLogoDiseno] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/cotizar/ia-diseno/estado")
      .then((res) => res.json())
      .then((data) => {
        setIaDisenoDisponible(Boolean(data.disponible));
        if (typeof data.intentosRestantes === "number") setIaDisenoIntentosRestantes(data.intentosRestantes);
      })
      .catch(() => setIaDisenoDisponible(false));
  }, []);

  // Generador de modelo 3D con Tripo: solo aparece si Jefa configuró
  // TRIPO_API_KEY. No cotiza precio ni plazo, solo adjunta un modelo 3D de
  // referencia (desde una imagen o un prompt de texto) a la solicitud.
  const [tripoDisponible, setTripoDisponible] = useState(false);
  const [tripoIntentosRestantes, setTripoIntentosRestantes] = useState(3);
  const [tripoCamino, setTripoCamino] = useState<"imagen" | "texto" | null>(null);
  const [tripoGenerando, setTripoGenerando] = useState(false);
  const [tripoError, setTripoError] = useState<string | null>(null);
  const [promptTripo, setPromptTripo] = useState("");

  useEffect(() => {
    fetch("/api/cotizar/tripo/estado")
      .then((res) => res.json())
      .then((data) => {
        setTripoDisponible(Boolean(data.disponible));
        if (typeof data.intentosRestantes === "number") setTripoIntentosRestantes(data.intentosRestantes);
      })
      .catch(() => setTripoDisponible(false));
  }, []);

  const [form, setForm] = useState({
    producto: productoInicial,
    cantidad: "",
    dimensiones: "",
    colores: "",
    fechaRequerida: "",
    observaciones: notaInicial,
    nombre: "",
    email: "",
    telefono: "",
    analisisIA: "",
    imagenIA: "",
    modeloTripoUrl: "",
    modeloTripoThumbnailUrl: "",
    modeloTripoTaskId: "",
  });

  function leerArchivoComoDataUrl(archivo: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const lector = new FileReader();
      lector.onload = () => resolve(String(lector.result));
      lector.onerror = () => reject(new Error("No pudimos leer el archivo."));
      lector.readAsDataURL(archivo);
    });
  }

  async function generarDisenoDesdeCero() {
    if (!descripcionDiseno.trim()) {
      setIaDisenoError("Describe brevemente el diseño que quieres crear.");
      return;
    }
    setIaDisenoError(null);
    setIaDisenoGenerando(true);
    try {
      const res = await fetch("/api/cotizar/ia-diseno/crear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ descripcion: descripcionDiseno, colores: coloresDiseno, logoBase64: logoDiseno }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIaDisenoError(data.error ?? "No pudimos generar el diseño.");
        return;
      }
      actualizar("imagenIA", `data:image/png;base64,${data.imagenBase64}`);
      if (typeof data.intentosRestantes === "number") setIaDisenoIntentosRestantes(data.intentosRestantes);
    } catch {
      setIaDisenoError("No pudimos generar el diseño. Intenta nuevamente.");
    } finally {
      setIaDisenoGenerando(false);
    }
  }

  async function transformarImagenConIA(archivo: File) {
    setIaDisenoError(null);
    setIaDisenoGenerando(true);
    try {
      const imagenBase64 = await leerArchivoComoDataUrl(archivo);
      const res = await fetch("/api/cotizar/ia-diseno/transformar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imagenBase64 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIaDisenoError(data.error ?? "No pudimos generar el diseño.");
        return;
      }
      actualizar("imagenIA", `data:image/png;base64,${data.imagenBase64}`);
      if (typeof data.intentosRestantes === "number") setIaDisenoIntentosRestantes(data.intentosRestantes);
    } catch {
      setIaDisenoError("No pudimos generar el diseño. Intenta nuevamente.");
    } finally {
      setIaDisenoGenerando(false);
    }
  }

  async function generarModeloTripoDesdeImagen(archivo: File) {
    setTripoError(null);
    setTripoGenerando(true);
    try {
      const imagenBase64 = await leerArchivoComoDataUrl(archivo);
      const res = await fetch("/api/cotizar/tripo/generar-desde-imagen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imagenBase64 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTripoError(data.error ?? "No pudimos generar el modelo 3D.");
        return;
      }
      actualizar("modeloTripoUrl", data.modelUrl);
      actualizar("modeloTripoThumbnailUrl", data.thumbnailUrl ?? "");
      actualizar("modeloTripoTaskId", data.taskId);
      if (typeof data.intentosRestantes === "number") setTripoIntentosRestantes(data.intentosRestantes);
    } catch {
      setTripoError("No pudimos generar el modelo 3D. Intenta nuevamente.");
    } finally {
      setTripoGenerando(false);
    }
  }

  async function generarModeloTripoDesdeTexto() {
    if (!promptTripo.trim()) {
      setTripoError("Describe brevemente el modelo 3D que quieres generar.");
      return;
    }
    setTripoError(null);
    setTripoGenerando(true);
    try {
      const res = await fetch("/api/cotizar/tripo/generar-desde-texto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: promptTripo }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTripoError(data.error ?? "No pudimos generar el modelo 3D.");
        return;
      }
      actualizar("modeloTripoUrl", data.modelUrl);
      actualizar("modeloTripoThumbnailUrl", data.thumbnailUrl ?? "");
      actualizar("modeloTripoTaskId", data.taskId);
      if (typeof data.intentosRestantes === "number") setTripoIntentosRestantes(data.intentosRestantes);
    } catch {
      setTripoError("No pudimos generar el modelo 3D. Intenta nuevamente.");
    } finally {
      setTripoGenerando(false);
    }
  }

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

            {iaDisenoDisponible && (
              <div className="mt-4 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3">
                <p className="text-sm font-medium">Generar un diseño con IA (opcional, beta)</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Esto no reemplaza la cotización: solo adelanta un diseño de referencia que se adjunta a tu
                  solicitud para que ya tengamos parte del trabajo hecho. Tienes {iaDisenoIntentosRestantes}{" "}
                  generación(es) disponibles hoy.
                </p>

                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIaDisenoCamino("crear")}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      iaDisenoCamino === "crear" ? "bg-primary text-white" : "border border-border"
                    }`}
                  >
                    Crear desde cero
                  </button>
                  <button
                    type="button"
                    onClick={() => setIaDisenoCamino("transformar")}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      iaDisenoCamino === "transformar" ? "bg-primary text-white" : "border border-border"
                    }`}
                  >
                    Ya tengo una imagen
                  </button>
                </div>

                {iaDisenoCamino === "crear" && (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={3}
                      placeholder="Describe el diseño que quieres: elementos, textos, temática..."
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                      value={descripcionDiseno}
                      onChange={(e) => setDescripcionDiseno(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="Colores deseados (opcional)"
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                      value={coloresDiseno}
                      onChange={(e) => setColoresDiseno(e.target.value)}
                    />
                    <label className="block text-xs text-muted-foreground">
                      Logo de referencia (opcional)
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="mt-1 block w-full text-sm"
                        onChange={(e) => {
                          const archivo = e.target.files?.[0];
                          if (archivo) void leerArchivoComoDataUrl(archivo).then(setLogoDiseno);
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={iaDisenoGenerando || iaDisenoIntentosRestantes <= 0}
                      onClick={() => void generarDisenoDesdeCero()}
                      className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                    >
                      {iaDisenoGenerando ? "Generando..." : "Generar diseño"}
                    </button>
                  </div>
                )}

                {iaDisenoCamino === "transformar" && (
                  <div className="mt-3">
                    <label className="block text-xs text-muted-foreground">
                      Sube una foto de tu pieza u objeto
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={iaDisenoGenerando || iaDisenoIntentosRestantes <= 0}
                        className="mt-1 block w-full text-sm disabled:opacity-60"
                        onChange={(e) => {
                          const archivo = e.target.files?.[0];
                          if (archivo) void transformarImagenConIA(archivo);
                        }}
                      />
                    </label>
                    {iaDisenoGenerando && <p className="mt-2 text-xs text-primary">Generando diseño...</p>}
                  </div>
                )}

                {iaDisenoError && <p className="mt-2 text-xs text-destructive">{iaDisenoError}</p>}
                {form.imagenIA && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-primary">Diseño generado (adjunto a tu solicitud)</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.imagenIA}
                      alt="Diseño generado con IA"
                      className="mt-1 max-h-48 rounded-lg border border-border"
                    />
                  </div>
                )}
              </div>
            )}

            {tripoDisponible && (
              <div className="mt-4 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3">
                <p className="text-sm font-medium">Genera un modelo 3D de tu idea (opcional)</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Esto no reemplaza la cotización: solo genera un modelo 3D de referencia que se adjunta a
                  tu solicitud. Tienes {tripoIntentosRestantes} generación(es) disponibles hoy.
                </p>

                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTripoCamino("imagen")}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      tripoCamino === "imagen" ? "bg-primary text-white" : "border border-border"
                    }`}
                  >
                    Subir imagen de referencia
                  </button>
                  <button
                    type="button"
                    onClick={() => setTripoCamino("texto")}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      tripoCamino === "texto" ? "bg-primary text-white" : "border border-border"
                    }`}
                  >
                    Describirlo en texto
                  </button>
                </div>

                {tripoCamino === "imagen" && (
                  <div className="mt-3">
                    <label className="block text-xs text-muted-foreground">
                      Sube una foto o imagen de referencia
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={tripoGenerando || tripoIntentosRestantes <= 0}
                        className="mt-1 block w-full text-sm disabled:opacity-60"
                        onChange={(e) => {
                          const archivo = e.target.files?.[0];
                          if (archivo) void generarModeloTripoDesdeImagen(archivo);
                        }}
                      />
                    </label>
                  </div>
                )}

                {tripoCamino === "texto" && (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={3}
                      placeholder="Describe el modelo 3D que quieres: forma, estilo, detalles..."
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                      value={promptTripo}
                      onChange={(e) => setPromptTripo(e.target.value)}
                    />
                    <button
                      type="button"
                      disabled={tripoGenerando || tripoIntentosRestantes <= 0}
                      onClick={() => void generarModeloTripoDesdeTexto()}
                      className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                    >
                      {tripoGenerando ? "Generando..." : "Generar modelo 3D"}
                    </button>
                  </div>
                )}

                {tripoGenerando && <p className="mt-2 text-xs text-primary">Generando modelo 3D, puede tardar un minuto...</p>}
                {tripoError && <p className="mt-2 text-xs text-destructive">{tripoError}</p>}
                {form.modeloTripoUrl && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-primary">Modelo 3D generado (adjunto a tu solicitud)</p>
                    {form.modeloTripoThumbnailUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={form.modeloTripoThumbnailUrl}
                        alt="Vista previa del modelo 3D generado"
                        className="mt-1 max-h-48 rounded-lg border border-border"
                      />
                    )}
                    <a
                      href={form.modeloTripoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-xs font-semibold text-primary underline"
                    >
                      Ver modelo 3D
                    </a>
                  </div>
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
