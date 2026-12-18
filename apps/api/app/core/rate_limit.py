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
