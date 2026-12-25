"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";

const TILT_MAXIMO_GRADOS = 8;

// Inclinación 3D sutil que sigue al cursor (tilt + brillo especular), solo en
// dispositivos con puntero real: en touch no hay "mousemove" continuo, así
// que el chequeo de matchMedia evita dejar el tilt pegado tras un tap.
export function useTilt<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [estilo, setEstilo] = useState<CSSProperties>({});
  const [tienePuntero, setTienePuntero] = useState(false);

  useEffect(() => {
    setTienePuntero(window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }, []);

  const manejarMovimiento = useCallback(
    (evento: MouseEvent<T>) => {
      if (!tienePuntero) return;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = (evento.clientX - rect.left) / rect.width;
      const y = (evento.clientY - rect.top) / rect.height;
      const rotateY = (x - 0.5) * TILT_MAXIMO_GRADOS * 2;
      const rotateX = (0.5 - y) * TILT_MAXIMO_GRADOS * 2;
      setEstilo({
        transform: `perspective(800px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`,
        ["--brillo-x" as string]: `${x * 100}%`,
        ["--brillo-y" as string]: `${y * 100}%`,
      });
    },
    [tienePuntero],
  );

  const manejarSalida = useCallback(() => {
    if (!tienePuntero) return;
    setEstilo({ transform: "perspective(800px) rotateX(0deg) rotateY(0deg)" });
  }, [tienePuntero]);

  return { ref, estilo, manejarMovimiento, manejarSalida, tienePuntero };
}
