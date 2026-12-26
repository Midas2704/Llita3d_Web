from collections import defaultdict
from datetime import datetime, timedelta, timezone
from threading import Lock

from fastapi import HTTPException, Request, status

MAX_INTENTOS = 5
VENTANA = timedelta(minutes=15)


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "desconocido"


class LimitadorIntentosLogin:
    """Bloquea intentos de login fallidos por IP. Estado en memoria del
    proceso: suficiente mientras la API corre en una sola instancia; si se
    escala a varios procesos/réplicas, esto debe moverse a un store
    compartido (p. ej. Redis)."""

    def __init__(self, max_intentos: int = MAX_INTENTOS, ventana: timedelta = VENTANA) -> None:
        self._max_intentos = max_intentos
        self._ventana = ventana
        self._intentos: dict[str, list[datetime]] = defaultdict(list)
        self._lock = Lock()

    def _purgar(self, ip: str) -> list[datetime]:
        limite = datetime.now(timezone.utc) - self._ventana
        vigentes = [t for t in self._intentos[ip] if t > limite]
        self._intentos[ip] = vigentes
        return vigentes

    def verificar(self, ip: str) -> None:
        with self._lock:
            if len(self._purgar(ip)) >= self._max_intentos:
                raise HTTPException(
                    status.HTTP_429_TOO_MANY_REQUESTS,
                    "Demasiados intentos fallidos. Intenta nuevamente en unos minutos.",
                )

    def registrar_fallo(self, ip: str) -> None:
        with self._lock:
            self._purgar(ip)
            self._intentos[ip].append(datetime.now(timezone.utc))

    def registrar_exito(self, ip: str) -> None:
        with self._lock:
            self._intentos.pop(ip, None)

    def reset(self) -> None:
        """Solo para tests: limpia todo el estado en memoria."""
        with self._lock:
            self._intentos.clear()


login_limiter = LimitadorIntentosLogin()


class LimitadorGeneracionesIA:
    """Limita cuántas veces una IP puede generar un diseño con IA en el
    cotizador (ambos caminos comparten el mismo cupo). Estado en memoria del
    proceso, igual que LimitadorIntentosLogin."""

    def __init__(self, max_generaciones: int = 3, ventana: timedelta = timedelta(days=1)) -> None:
        self._max = max_generaciones
        self._ventana = ventana
        self._usos: dict[str, list[datetime]] = defaultdict(list)
        self._lock = Lock()

    def _purgar(self, ip: str) -> list[datetime]:
        limite = datetime.now(timezone.utc) - self._ventana
        vigentes = [t for t in self._usos[ip] if t > limite]
        self._usos[ip] = vigentes
        return vigentes

    def restantes(self, ip: str, maximo: int | None = None) -> int:
        """`maximo` permite usar un cupo configurado en caliente (ver
        ConfiguracionGlobal.limite_intentos_ia_diseno) en vez del valor fijo
        con el que se instanció el limitador."""
        tope = self._max if maximo is None else maximo
        with self._lock:
            return max(0, tope - len(self._purgar(ip)))

    def consumir(self, ip: str, maximo: int | None = None) -> None:
        tope = self._max if maximo is None else maximo
        with self._lock:
            if len(self._purgar(ip)) >= tope:
                raise HTTPException(
                    status.HTTP_429_TOO_MANY_REQUESTS,
                    "Ya usaste tus generaciones de diseño con IA disponibles por hoy.",
                )
            self._usos[ip].append(datetime.now(timezone.utc))

    def reset(self) -> None:
        """Solo para tests: limpia todo el estado en memoria."""
        with self._lock:
            self._usos.clear()


ia_diseno_limiter = LimitadorGeneracionesIA()

# Mismo mecanismo de cupo por IP que ia_diseno_limiter, reutilizado para
# limitar cuántas veces se puede pedir un link de recuperación de
# contraseña (evita que alguien spamee de emails a una casilla ajena).
recuperacion_password_limiter = LimitadorGeneracionesIA(max_generaciones=5, ventana=timedelta(hours=1))

# limitar cuántas veces un cliente puede pedir que se reenvíe el email de
# verificación (evita spamear su propia casilla si hace clic muchas veces).
reenvio_verificacion_limiter = LimitadorGeneracionesIA(max_generaciones=3, ventana=timedelta(hours=1))

# Mismo mecanismo de cupo por IP, reutilizado para limitar cuántas preguntas
# puede dejar una IP en /producto/[slug] (público, sin login) por día.
preguntas_producto_limiter = LimitadorGeneracionesIA(max_generaciones=3, ventana=timedelta(days=1))
