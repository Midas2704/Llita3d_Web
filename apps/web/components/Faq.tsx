"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

// Preguntas frecuentes pensadas para quien cotiza/compra por primera vez.
const preguntas = [
  {
    pregunta: "¿Cómo pido una cotización?",
    respuesta:
      "Completa el formulario en \"Cotizar\" con lo que necesitas (producto, cantidad, colores). Te contactamos para confirmar precio y plazo; la solicitud en sí no tiene costo.",
  },
  {
    pregunta: "¿Cuánto demora la fabricación?",
    respuesta:
      "Depende del producto y la cantidad. Cada ficha de producto muestra un plazo estimado referencial; el plazo definitivo se confirma junto con la cotización.",
  },
  {
    pregunta: "¿Qué métodos de pago aceptan?",
    respuesta:
      "Por ahora el pago se confirma por transferencia bancaria una vez aprobada la cotización. Estamos evaluando sumar otros medios de pago.",
  },
  {
    pregunta: "¿Puedo pedir un diseño personalizado?",
    respuesta:
      "Sí. Puedes subir tu logo o referencia al cotizar, o describir la idea en observaciones y la afinamos contigo antes de producir.",
  },
  {
    pregunta: "¿En qué materiales imprimen?",
    respuesta:
      "Trabajamos principalmente en PLA y PETG, y TPU para piezas flexibles. Revisa la ficha técnica de materiales para tolerancias y tamaño máximo de impresión.",
  },
  {
    pregunta: "¿Hacen envíos?",
    respuesta:
      "Sí, coordinamos despacho una vez pagado el pedido. El estado de envío queda disponible en tu cuenta dentro de \"Mis pedidos\".",
  },
];

export default function Faq() {
  const [abierta, setAbierta] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-16">
      <h2 className="text-2xl font-bold">Preguntas frecuentes</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        ¿Es tu primera vez con nosotros? Aquí respondemos las dudas más comunes.
      </p>

      <div className="mt-6 divide-y divide-border rounded-xl border border-border bg-surface">
        {preguntas.map((item, i) => {
          const abiertaActual = abierta === i;
          return (
            <div key={item.pregunta}>
              <button
                type="button"
                onClick={() => setAbierta(abiertaActual ? null : i)}
                aria-expanded={abiertaActual}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold transition-colors hover:text-primary"
              >
                {item.pregunta}
                <ChevronDown
                  size={18}
                  className={`shrink-0 transition-transform duration-200 ${abiertaActual ? "rotate-180 text-primary" : ""}`}
                  aria-hidden
                />
              </button>
              {abiertaActual && (
                <p className="px-5 pb-4 text-sm text-muted-foreground">{item.respuesta}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
