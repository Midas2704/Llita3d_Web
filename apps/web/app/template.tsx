"use client";

import { motion } from "framer-motion";

// Next.js crea una instancia nueva de template.tsx en cada navegación, así que
// esta transición de fade/slide se aplica a todas las páginas sin tocar cada una.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
