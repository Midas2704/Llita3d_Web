"use client";

import { motion } from "framer-motion";

// Imagen de reemplazo mientras no exista el banco de fotografías real del taller.
function hashToHue(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 360;
}

export default function PlaceholderImage({
  seed,
  label,
  className = "",
}: {
  seed: string;
  label?: string;
  className?: string;
}) {
  const hue = hashToHue(seed);
  return (
    <motion.div
      className={`flex items-center justify-center text-center text-sm font-medium text-white/90 ${className}`}
      style={{
        background: `linear-gradient(135deg, hsl(${hue} 70% 45%), hsl(${(hue + 40) % 360} 70% 35%))`,
      }}
      whileHover={{ scale: 1.03 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      role="img"
      aria-label={label ?? "Imagen del producto"}
    >
      <span className="px-3">{label}</span>
    </motion.div>
  );
}
