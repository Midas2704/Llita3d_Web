"use client";

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const [esClaro, setEsClaro] = useState(false);

  useEffect(() => {
    setEsClaro(document.documentElement.classList.contains("light"));
  }, []);

  function alternar() {
    const nuevoEsClaro = !esClaro;
    document.documentElement.classList.toggle("light", nuevoEsClaro);
    try {
      localStorage.setItem("tema", nuevoEsClaro ? "light" : "dark");
    } catch {
      // Si localStorage no está disponible (modo privado estricto), el
      // cambio sigue funcionando para esta visita, solo no se recuerda.
    }
    setEsClaro(nuevoEsClaro);
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={esClaro ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
      title={esClaro ? "Modo oscuro" : "Modo claro"}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground transition hover:border-primary hover:text-primary"
    >
      {esClaro ? <Moon size={16} /> : <Sun size={16} />}
    </button>
  );
}
