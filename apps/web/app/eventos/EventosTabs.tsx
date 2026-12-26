"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, MapPin } from "lucide-react";
import { urlImagenEvento, type Evento } from "@/lib/eventosCliente";

function formatearFecha(fecha: string, fechaFin?: string | null): string {
  const opciones: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
  const inicio = new Date(`${fecha}T00:00:00`).toLocaleDateString("es-CL", opciones);
  if (!fechaFin || fechaFin === fecha) return inicio;
  const fin = new Date(`${fechaFin}T00:00:00`).toLocaleDateString("es-CL", opciones);
  return `${inicio} — ${fin}`;
}

function TarjetaEvento({ evento }: { evento: Evento }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition-shadow hover:border-primary/40 hover:shadow-lg"
    >
      <Link href={`/eventos/${evento.id}`} className="group block">
        {evento.fotoPortadaUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={urlImagenEvento(evento.fotoPortadaUrl)}
            alt={evento.titulo}
            className="h-44 w-full bg-background object-contain"
          />
        ) : (
          <div className="flex h-44 w-full items-center justify-center bg-primary/5 text-primary">
            <Calendar size={32} aria-hidden />
          </div>
        )}
        <div className="p-4">
          <p className="font-semibold group-hover:text-primary">{evento.titulo}</p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar size={13} aria-hidden />
            {formatearFecha(evento.fechaInicio, evento.fechaFin)}
          </p>
          {evento.lugar && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin size={13} aria-hidden />
              {evento.lugar}
            </p>
          )}
          {evento.descripcion && (
            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{evento.descripcion}</p>
          )}
        </div>
      </Link>
    </motion.div>
  );
}

export default function EventosTabs({ eventos }: { eventos: Evento[] }) {
  const proximos = eventos.filter((e) => e.tipo === "PROXIMO");
  const pasados = eventos.filter((e) => e.tipo === "PASADO");
  const [tab, setTab] = useState<"PROXIMO" | "PASADO">(proximos.length > 0 ? "PROXIMO" : "PASADO");

  const visibles = tab === "PROXIMO" ? proximos : pasados;

  return (
    <div>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setTab("PROXIMO")}
          className={`relative rounded-full border px-4 py-2 text-sm transition-colors ${
            tab === "PROXIMO" ? "border-primary text-primary" : "border-border hover:border-primary hover:text-primary"
          }`}
        >
          {tab === "PROXIMO" && (
            <motion.span
              layoutId="eventos-tab-activo"
              className="absolute inset-0 -z-10 rounded-full bg-primary/10"
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
          )}
          Próximos eventos ({proximos.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("PASADO")}
          className={`relative rounded-full border px-4 py-2 text-sm transition-colors ${
            tab === "PASADO" ? "border-primary text-primary" : "border-border hover:border-primary hover:text-primary"
          }`}
        >
          {tab === "PASADO" && (
            <motion.span
              layoutId="eventos-tab-activo"
              className="absolute inset-0 -z-10 rounded-full bg-primary/10"
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
          )}
          Experiencias pasadas ({pasados.length})
        </button>
      </div>

      <motion.div layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {visibles.map((evento) => (
            <TarjetaEvento key={evento.id} evento={evento} />
          ))}
        </AnimatePresence>
        {visibles.length === 0 && (
          <p className="text-muted-foreground">
            {tab === "PROXIMO" ? "Todavía no hay próximos eventos agendados." : "Todavía no hay experiencias pasadas publicadas."}
          </p>
        )}
      </motion.div>
    </div>
  );
}
