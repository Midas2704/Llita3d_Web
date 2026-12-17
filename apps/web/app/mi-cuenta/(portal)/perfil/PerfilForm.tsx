"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

type Errores = Record<string, string[] | undefined>;

export default function PerfilForm({
  inicial,
}: {
  inicial: { nombre: string; telefono: string; direccion: string; email: string };
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    nombre: inicial.nombre,
    telefono: inicial.telefono,
    direccion: inicial.direccion,
  });
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorGeneral(null);
    setErrores({});
    setGuardado(false);
    try {
      const res = await fetch("/api/mi-cuenta/perfil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.issues) setErrores(data.issues);
        else setErrorGeneral(data.error ?? "No pudimos guardar los cambios.");
        return;
      }
      setGuardado(true);
      router.refresh();
    } catch {
      setErrorGeneral("No pudimos guardar los cambios. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  const campoError = (campo: string) => errores[campo]?.[0];

  return (
    <form onSubmit={enviar} className="mt-6 max-w-md space-y-4">
      {errorGeneral && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {errorGeneral}
        </p>
      )}
      {guardado && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300"
        >
          Perfil actualizado.
        </motion.p>
      )}

      <label className="block text-sm font-medium">
        Correo (no editable)
        <input
          disabled
          value={inicial.email}
          className="mt-1 w-full rounded-lg border border-neutral-200 bg-neutral-100 px-3 py-2 text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900"
        />
      </label>
      <label className="block text-sm font-medium">
        Nombre completo
        <input
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          value={form.nombre}
          onChange={(e) => setForm({ ...form, nombre: e.target.value })}
        />
        {campoError("nombre") && <p className="mt-1 text-sm text-red-600">{campoError("nombre")}</p>}
      </label>
      <label className="block text-sm font-medium">
        Teléfono
        <input
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          value={form.telefono}
          onChange={(e) => setForm({ ...form, telefono: e.target.value })}
        />
        {campoError("telefono") && <p className="mt-1 text-sm text-red-600">{campoError("telefono")}</p>}
      </label>
      <label className="block text-sm font-medium">
        Dirección (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          value={form.direccion}
          onChange={(e) => setForm({ ...form, direccion: e.target.value })}
        />
      </label>
      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700 disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar cambios"}
      </button>
    </form>
  );
}
