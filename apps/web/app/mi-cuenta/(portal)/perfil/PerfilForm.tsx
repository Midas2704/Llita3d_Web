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
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {errorGeneral}
        </p>
      )}
      {guardado && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg bg-success/10 p-3 text-sm text-success"
        >
          Perfil actualizado.
        </motion.p>
      )}

      <label className="block text-sm font-medium">
        Correo (no editable)
        <input
          disabled
          value={inicial.email}
          className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-muted-foreground"
        />
      </label>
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
        Teléfono
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.telefono}
          onChange={(e) => setForm({ ...form, telefono: e.target.value })}
        />
        {campoError("telefono") && <p className="mt-1 text-sm text-destructive">{campoError("telefono")}</p>}
      </label>
      <label className="block text-sm font-medium">
        Dirección (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={form.direccion}
          onChange={(e) => setForm({ ...form, direccion: e.target.value })}
        />
      </label>
      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar cambios"}
      </button>
    </form>
  );
}
