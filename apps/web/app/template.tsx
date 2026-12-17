"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

// Next.js remonta este template en cada navegación, lo que permite una
// transición de entrada simple entre páginas sin librerías de routing extra.
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
