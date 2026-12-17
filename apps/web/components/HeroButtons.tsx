"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export default function HeroButtons() {
  return (
    <div className="mt-8 flex flex-wrap gap-4">
      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
        <Link
          href="/cotizar"
          className="inline-block rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-700"
        >
          Pide tu cotización
        </Link>
      </motion.div>
      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
        <Link
          href="/catalogo"
          className="inline-block rounded-full border border-neutral-300 px-6 py-3 text-sm font-semibold hover:border-sky-600 hover:text-sky-600 dark:border-neutral-700"
        >
          Ver catálogo
        </Link>
      </motion.div>
    </div>
  );
}
