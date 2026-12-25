"use client";

import { useState } from "react";
import { motion } from "framer-motion";

type Errores = Record<string, string[] | undefined>;

export default function CotizarRapidoForm() {
  const [foto, setFoto] = useState<string | null>(null);
  const [fotoNombre, setFotoNombre] = useState<string | null>(null);
  const [telefono, setTelefono] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [referencia, setReferencia] = useState<string | null>(null);

  function leerArchivoComoDataUrl(archivo: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const lector = new FileReader();
      lector.onload = () => resolve(String(lector.result));
      lector.onerror = () => reject(new Error("No pudimos leer el archivo."));
      lector.readAsDataURL(archivo);
    });
  }

  async function manejarFoto(archivo: File) {
    try {
      const dataUrl = await leerArchivoComoDataUrl(archivo);
      setFoto(dataUrl);
      setFotoNombre(archivo.name);
    } catch {
      setErrorGeneral("No pudimos leer la foto. Intenta con otra imagen.");
    }
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorGeneral(null);
    setErrores({});

    try {
      const res = await fetch("/api/cotizar/rapido", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ foto: foto ?? "", telefono, descripcion }),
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

  const campoError = (campo: string) => errores[campo]?.[0];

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
          Te escribiremos pronto por WhatsApp con la cotización. Esta solicitud no incluye precio
          ni plazo definitivo todavía.
        </p>
      </motion.div>
    );
  }

  return (
    <form onSubmit={enviar} className="space-y-6">
      {errorGeneral && (
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{errorGeneral}</p>
      )}

      <label className="block text-sm font-medium">
        Foto de lo que necesitas
        <input
          type="file"
          required
          accept="image/png,image/jpeg,image/webp"
          className="mt-1 block w-full text-sm"
          onChange={(e) => {
            const archivo = e.target.files?.[0];
            if (archivo) void manejarFoto(archivo);
          }}
        />
        {fotoNombre && <span className="mt-1 block text-xs text-muted-foreground">{fotoNombre}</span>}
        {campoError("foto") && <p className="mt-1 text-sm text-destructive">{campoError("foto")}</p>}
      </label>

      <label className="block text-sm font-medium">
        ¿Qué necesitas? (breve)
        <textarea
          rows={3}
          required
          placeholder="Ej: una medalla personalizada para un evento deportivo"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
        {campoError("descripcion") && (
          <p className="mt-1 text-sm text-destructive">{campoError("descripcion")}</p>
        )}
      </label>

      <label className="block text-sm font-medium">
        Teléfono (obligatorio)
        <input
          type="tel"
          required
          minLength={6}
          placeholder="Ej: +56 9 1234 5678"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
        />
        <span className="mt-1 block text-xs text-muted-foreground">
          Te escribiremos por WhatsApp a este número con tu cotización.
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
        {enviando ? "Enviando..." : "Enviar cotización express"}
      </motion.button>
    </form>
  );
}
