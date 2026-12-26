"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import PasswordInput from "@/components/PasswordInput";

export default function LoginForm() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/mi-cuenta/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos iniciar sesión.");
        return;
      }
      router.push("/mi-cuenta");
      router.refresh();
    } catch {
      setError("No pudimos iniciar sesión. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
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
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
      </label>
      <label className="block text-sm font-medium">
        Contraseña
        <PasswordInput
          required
          autoComplete="current-password"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
        />
      </label>
      <p className="text-right text-sm">
        <Link href="/mi-cuenta/recuperar-contrasena" className="font-semibold text-primary hover:underline">
          ¿Olvidaste tu contraseña?
        </Link>
      </p>
      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02] hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Ingresando..." : "Ingresar"}
      </button>
      <p className="text-center text-sm text-muted-foreground">
        ¿No tienes cuenta?{" "}
        <Link href="/mi-cuenta/registro" className="font-semibold text-primary hover:underline">
          Crea una aquí
        </Link>
      </p>
    </motion.form>
  );
}
