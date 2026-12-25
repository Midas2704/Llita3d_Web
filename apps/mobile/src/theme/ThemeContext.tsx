import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { darkColors, pastelColors, type Colors } from "./tokens";

export type TemaId = "oscuro" | "pastel";

const CLAVE_STORAGE = "@llita_tema";

const PALETAS: Record<TemaId, Colors> = {
  oscuro: darkColors,
  pastel: pastelColors,
};

export const TEMAS_DISPONIBLES: { id: TemaId; etiqueta: string }[] = [
  { id: "oscuro", etiqueta: "Oscuro" },
  { id: "pastel", etiqueta: "Pastel" },
];

type ThemeContextValue = {
  tema: TemaId;
  colores: Colors;
  setTema: (tema: TemaId) => void;
  alternarTema: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, setTemaState] = useState<TemaId>("oscuro");

  useEffect(() => {
    AsyncStorage.getItem(CLAVE_STORAGE)
      .then((guardado) => {
        if (guardado === "pastel" || guardado === "oscuro") {
          setTemaState(guardado);
        }
      })
      .catch(() => {});
  }, []);

  const setTema = (nuevo: TemaId) => {
    setTemaState(nuevo);
    AsyncStorage.setItem(CLAVE_STORAGE, nuevo).catch(() => {});
  };

  const alternarTema = () => setTema(tema === "oscuro" ? "pastel" : "oscuro");

  const value = useMemo<ThemeContextValue>(
    () => ({ tema, colores: PALETAS[tema], setTema, alternarTema }),
    [tema],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTema(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTema debe usarse dentro de <ThemeProvider>");
  }
  return ctx;
}

/** Paleta de colores activa (respeta el tema elegido por el usuario). */
export function useThemeColors(): Colors {
  return useTema().colores;
}
