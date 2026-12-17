"use client";

import { useState } from "react";
import { motion } from "framer-motion";

type Errores = Record<string, string[] | undefined>;

export default function ContactoForm() {
  const [form, setForm] = useState({ nombre: "", email: "", telefono: "", mensaje: "" });
  const [enviando, setEnviando] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [referencia, setReferencia] = useState<string | null>(null);

  function actualizar(campo: keyof typeof form, valor: string) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorGeneral(null);
    setErrores({});

    try {
      const res = await fetch("/api/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.issues) {
          setErrores(data.issues);
        } else {
          setErrorGeneral(data.error ?? "No pudimos enviar tu mensaje. Intenta nuevamente.");
        }
        return;
      }

      setReferencia(data.referencia);
    } catch {
      setErrorGeneral("No pudimos enviar tu mensaje. Revisa tu conexión e intenta nuevamente.");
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
        <h2 className="text-2xl font-bold text-success">¡Mensaje enviado!</h2>
        <p className="mt-2 text-success">
          Referencia <span className="font-mono font-semibold">{referencia}</span>. Te responderemos
          a la brevedad.
        </p>
      </motion.div>
    );
  }

  const campoError = (campo: string) => errores[campo]?.[0];

  return (
    <form onSubmit={enviar} className="space-y-4">
      {errorGeneral && (
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {errorGeneral}
        </p>
      )}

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
        Teléfono (opcional)
        <input
          type="tel"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.telefono}
          onChange={(e) => actualizar("telefono", e.target.value)}
        />
      </label>

      <label className="block text-sm font-medium">
        Mensaje
        <textarea
          rows={5}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.mensaje}
          onChange={(e) => actualizar("mensaje", e.target.value)}
        />
        {campoError("mensaje") && <p className="mt-1 text-sm text-destructive">{campoError("mensaje")}</p>}
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Enviando..." : "Enviar mensaje"}
      </button>
    </form>
  );
}
