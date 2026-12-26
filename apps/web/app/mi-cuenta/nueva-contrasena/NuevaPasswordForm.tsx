"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import PasswordInput from "@/components/PasswordInput";

export default function NuevaPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);

  if (!token) {
    return (
      <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
        Este link no es válido. Pide uno nuevo desde{" "}
        <Link href="/mi-cuenta/recuperar-contrasena" className="font-semibold underline">
          recuperar contraseña
        </Link>
        .
      </p>
    );
  }

  if (listo) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-4"
      >
        <p className="rounded-lg bg-primary/10 p-3 text-sm text-foreground">
          Tu contraseña se actualizó correctamente.
        </p>
        <button
          onClick={() => router.push("/mi-cuenta/login")}
          className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02] hover:bg-primary-hover"
        >
          Ir a ingresar
        </button>
      </motion.div>
    );
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/mi-cuenta/nueva-contrasena", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos restablecer tu contraseña.");
        return;
      }
      setListo(true);
    } catch {
      setError("No pudimos restablecer tu contraseña. Revisa tu conexión.");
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
        Nueva contraseña
        <PasswordInput
          required
          autoComplete="new-password"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={password}
          onChange={setPassword}
        />
      </label>
      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02] hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar nueva contraseña"}
      </button>
    </motion.form>
  );
}
