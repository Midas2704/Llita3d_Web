import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { login as apiLogin, logout as apiLogout, obtenerPerfil } from "../api/auth";
import { ApiError, getToken, setToken } from "../api/client";
import type { Usuario } from "../types";

interface AuthContextValue {
  usuario: Usuario | null;
  cargando: boolean;
  error: string | null;
  iniciarSesion: (email: string, password: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (!token) {
        setCargando(false);
        return;
      }
      try {
        const perfil = await obtenerPerfil();
        setUsuario(perfil);
      } catch {
        await setToken(null);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  const iniciarSesion = async (email: string, password: string) => {
    setError(null);
    try {
      const token = await apiLogin(email, password);
      await setToken(token);
      const perfil = await obtenerPerfil();
      setUsuario(perfil);
    } catch (err) {
      const mensaje =
        err instanceof ApiError
          ? err.status === 401
            ? "Correo o contraseña incorrectos."
            : err.status === 429
              ? "Demasiados intentos. Espera unos minutos."
              : err.message
          : "No se pudo conectar con el servidor.";
      setError(mensaje);
      throw err;
    }
  };

  const cerrarSesion = async () => {
    try {
      await apiLogout();
    } catch {
      // Si el logout falla (sin red, token vencido) igual limpiamos la
      // sesión local: no tiene sentido dejar al usuario atrapado.
    }
    await setToken(null);
    setUsuario(null);
  };

  const value = useMemo(
    () => ({ usuario, cargando, error, iniciarSesion, cerrarSesion }),
    [usuario, cargando, error],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return context;
}
