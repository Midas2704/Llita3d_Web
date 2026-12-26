"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

export default function RecuperarPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  // Solo viene presente en desarrollo/pruebas, mientras no haya un proveedor
  // de email configurado en el backend: permite probar el flujo completo
  // sin depender de un correo real.
  const [tokenDePrueba, setTokenDePrueba] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/mi-cuenta/recuperar-contrasena", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos procesar la solicitud.");
        return;
      }
      setMensaje(data.mensaje);
      setTokenDePrueba(data.token ?? null);
    } catch {
      setError("No pudimos procesar la solicitud. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  if (mensaje) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-4"
      >
        <p className="rounded-lg bg-primary/10 p-3 text-sm text-foreground">{mensaje}</p>
        {tokenDePrueba && (
          <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
            El envío de emails aún no está conectado. Para probar el flujo, usa este link:{" "}
            <Link
              href={`/mi-cuenta/nueva-contrasena?token=${tokenDePrueba}`}
              className="font-semibold underline"
            >
              crear nueva contraseña
            </Link>
          </p>
        )}
      </motion.div>
    );
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      onSubmit={enviar}
      className="space-y-4"
    >
      {error && (
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>
      )}
      <label className="block text-sm font-medium">
        Correo electrónico
        <input
          type="email"
          required
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02] hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Enviando..." : "Enviar instrucciones"}
      </button>
      <p className="text-center text-sm text-muted-foreground">
        <Link href="/mi-cuenta/login" className="font-semibold text-primary hover:underline">
          Volver a ingresar
        </Link>
      </p>
    </motion.form>
  );
}
