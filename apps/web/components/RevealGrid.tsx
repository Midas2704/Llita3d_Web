"use client";

import { motion, type Variants } from "framer-motion";
import { Children, type ReactNode } from "react";

// Envuelve un grid de tarjetas (server-rendered) y anima su entrada en cascada
// cuando aparece en el viewport, para que el catálogo/portafolio se sienta más
// dinámico en vez de aparecer todo de golpe.
const contenedor: Variants = {
  oculto: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const item: Variants = {
  oculto: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

export default function RevealGrid({
  children,
  className,
  itemClassName,
}: {
  children: ReactNode;
  className?: string;
  // Clase extra por posición, para grids heterogéneos (ej. catálogo con
  // cards grandes/normales alternadas). Opcional: el resto de usos del
  // componente no la necesita.
  itemClassName?: (indice: number) => string | undefined;
}) {
  // Children.toArray (no Array.isArray) porque el llamador suele pasar más de
  // una expresión entre llaves (el .map() de las tarjetas + un estado vacío
  // condicional al lado); eso hace que "children" sea un array de 2 elementos
  // donde el primero es a su vez el array de tarjetas completo. Con
  // Array.isArray, ese array anidado se envolvía entero en una sola celda del
  // grid (todas las tarjetas apiladas en una columna, el resto vacías).
  // Children.toArray aplana cualquier anidamiento/fragmento y descarta los
  // hijos falsy (el `&&` del estado vacío cuando no aplica).
  const hijos = Children.toArray(children);
  return (
    <motion.div
      className={className}
      variants={contenedor}
      initial="oculto"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
    >
      {hijos.map((hijo, i) => (
        <motion.div key={i} variants={item} className={itemClassName?.(i)}>
          {hijo}
        </motion.div>
      ))}
    </motion.div>
  );
}
