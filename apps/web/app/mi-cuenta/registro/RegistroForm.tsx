"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import PasswordInput from "@/components/PasswordInput";

type Errores = Record<string, string[] | undefined>;

export default function RegistroForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Prellenado al llegar desde el link de referido de otro cliente (ver
  // /mi-cuenta: "Comparte tu código").
  const codigoReferidoInicial = (searchParams.get("ref") ?? "").toUpperCase();
  const [form, setForm] = useState({
    nombre: "",
    email: "",
    telefono: "",
    password: "",
    codigoReferido: codigoReferidoInicial,
  });
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorGeneral(null);
    setErrores({});
    try {
      const res = await fetch("/api/mi-cuenta/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.issues) setErrores(data.issues);
        else setErrorGeneral(data.error ?? "No pudimos crear tu cuenta.");
        return;
      }
      router.push("/mi-cuenta");
      router.refresh();
    } catch {
      setErrorGeneral("No pudimos crear tu cuenta. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  const campoError = (campo: string) => errores[campo]?.[0];

  return (
    <motion.form
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      onSubmit={enviar}
      className="space-y-4"
    >
      {errorGeneral && (
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {errorGeneral}
        </p>
      )}
      <label className="block text-sm font-medium">
        Nombre completo
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.nombre}
          onChange={(e) => setForm({ ...form, nombre: e.target.value })}
        />
        {campoError("nombre") && <p className="mt-1 text-sm text-destructive">{campoError("nombre")}</p>}
      </label>
      <label className="block text-sm font-medium">
        Correo electrónico
        <input
          type="email"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        {campoError("email") && <p className="mt-1 text-sm text-destructive">{campoError("email")}</p>}
      </label>
      <label className="block text-sm font-medium">
        Teléfono
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.telefono}
          onChange={(e) => setForm({ ...form, telefono: e.target.value })}
        />
        {campoError("telefono") && <p className="mt-1 text-sm text-destructive">{campoError("telefono")}</p>}
      </label>
      <label className="block text-sm font-medium">
        Contraseña
        <PasswordInput
          autoComplete="new-password"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
        />
        {campoError("password") && <p className="mt-1 text-sm text-destructive">{campoError("password")}</p>}
      </label>
      <label className="block text-sm font-medium">
        ¿Tienes un código de referido? (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 uppercase outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          placeholder="Ej: LLITA-AB12C3"
          value={form.codigoReferido}
          onChange={(e) => setForm({ ...form, codigoReferido: e.target.value.toUpperCase() })}
        />
        {campoError("codigoReferido") && (
          <p className="mt-1 text-sm text-destructive">{campoError("codigoReferido")}</p>
        )}
      </label>
      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02] hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Creando cuenta..." : "Crear cuenta"}
      </button>
    </motion.form>
  );
}
