"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  // Evita el parpadeo/mismatch de hidratación: el ícono real solo se
  // conoce en el cliente (next-themes lee localStorage después del mount).
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  const esClaro = montado && resolvedTheme === "light";

  return (
    <button
      type="button"
      aria-label={esClaro ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
      onClick={() => setTheme(esClaro ? "dark" : "light")}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:border-primary/40 hover:text-primary ${className}`}
    >
      {montado ? esClaro ? <Sun size={18} /> : <Moon size={18} /> : <Moon size={18} className="opacity-0" />}
    </button>
  );
}
