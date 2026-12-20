"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";

type Estado = "cargando" | "ok" | "error";

export default function VerificarEmailStatus() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [estado, setEstado] = useState<Estado>("cargando");
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    if (!token) {
      setEstado("error");
      setMensaje("Este link no es válido.");
      return;
    }
    fetch(`/api/mi-cuenta/verificar-email?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "No pudimos verificar tu correo.");
        setEstado("ok");
        setMensaje(data.mensaje);
      })
      .catch((error: Error) => {
        setEstado("error");
        setMensaje(error.message);
      });
  }, [token]);

  if (estado === "cargando") {
    return <p className="text-sm text-muted-foreground">Verificando tu correo...</p>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      <p
        className={`rounded-lg p-3 text-sm ${
          estado === "ok" ? "bg-primary/10 text-foreground" : "bg-destructive/10 text-destructive"
        }`}
      >
        {mensaje}
      </p>
      <Link
        href="/mi-cuenta"
        className="block w-full rounded-full bg-primary px-6 py-3 text-center text-sm font-semibold text-white transition-transform hover:scale-[1.02] hover:bg-primary-hover"
      >
        Ir a mi cuenta
      </Link>
    </motion.div>
  );
}
