"use client";

import { useState } from "react";

export default function AvisoVerificacionEmail() {
  const [estado, setEstado] = useState<"idle" | "enviando" | "enviado" | "error">("idle");
  const [mensaje, setMensaje] = useState<string | null>(null);

  async function reenviar() {
    setEstado("enviando");
    setMensaje(null);
    try {
      const res = await fetch("/api/mi-cuenta/reenviar-verificacion", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No pudimos reenviar el correo.");
      setEstado("enviado");
      setMensaje(data.mensaje);
    } catch (error) {
      setEstado("error");
      setMensaje(error instanceof Error ? error.message : "No pudimos reenviar el correo.");
    }
  }

  return (
    <div className="mb-6 flex flex-col gap-2 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning sm:flex-row sm:items-center sm:justify-between">
      <p>
        {mensaje && estado !== "error" ? mensaje : "Verifica tu correo para poder comprar o pagar en el sitio."}
      </p>
      <button
        onClick={reenviar}
        disabled={estado === "enviando"}
        className="shrink-0 rounded-full border border-warning/40 px-4 py-1.5 font-semibold text-warning transition-colors hover:bg-warning/20 disabled:opacity-60"
      >
        {estado === "enviando" ? "Enviando..." : "Reenviar verificación"}
      </button>
    </div>
  );
}
