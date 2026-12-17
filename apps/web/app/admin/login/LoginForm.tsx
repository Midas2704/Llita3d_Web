"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import PasswordInput from "@/components/PasswordInput";

export default function AdminLoginForm() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos iniciar sesión.");
        return;
      }
      router.push("/admin");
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
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
      )}
      <label className="block text-sm font-medium">
        Correo corporativo
        <input
          type="email"
          required
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
      </label>
      <label className="block text-sm font-medium">
        Contraseña
        <PasswordInput
          required
          autoComplete="current-password"
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
        />
      </label>
      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02] disabled:opacity-60 dark:bg-white dark:text-neutral-900"
      >
        {enviando ? "Ingresando..." : "Ingresar al panel"}
      </button>
      <p className="rounded-lg bg-neutral-100 p-3 text-center text-xs text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400">
        Demo SUPERADMIN: admin@llita3d.cl / Llita123
        <br />
        Demo COMERCIAL: comercial@llita3d.cl / Llita123
      </p>
    </motion.form>
  );
}
