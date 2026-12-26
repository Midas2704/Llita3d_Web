from app.models.audit import AuditLog  # noqa: F401
from app.models.bundles import Bundle, BundleItem  # noqa: F401
from app.models.catalogo import PreguntaProducto, ProductoCatalogo, ProductoTienda  # noqa: F401
from app.models.comercial import (  # noqa: F401
    Cliente,
    EstadoPedido,
    EventoHistorialPedido,
    Favorito,
    FotoCliente,
    ItemFavoritoTipo,
    MetodoPago,
    PagoPedido,
    Pedido,
    PushSubscription,
    Submission,
    TipoSubmission,
)
from app.models.configuracion_global import ConfiguracionGlobal, PreguntaFrecuente  # noqa: F401
from app.models.crm import NotaInterna, Oportunidad  # noqa: F401
from app.models.drops import Drop  # noqa: F401
from app.models.fidelizacion import (  # noqa: F401
    ConfigFidelizacion,
    RecompensaTarjeta,
    SelloTarjeta,
    TarjetaFidelizacion,
    TipoRecompensaFidelizacion,
)
from app.models.finanzas import Gasto  # noqa: F401
from app.models.logistica import Envio  # noqa: F401
from app.models.marca import ConfiguracionMarca, MedioHero  # noqa: F401
from app.models.marketing import Campana, TrabajoPortafolio  # noqa: F401
from app.models.misiones import (  # noqa: F401
    CondicionMisionTipo,
    EstadoMisionCompletada,
    Mision,
    MisionCompletada,
    RecompensaMisionTipo,
    TipoMision,
)
from app.models.nosotros import MiembroEquipo, PaginaNosotros  # noqa: F401
from app.models.produccion import (  # noqa: F401
    ConfiguracionPrecioMaterial,
    ItemInventario,
    MaterialImpresion,
    OrdenTaller,
    ParametrosCalculadora,
)
from app.models.puntos import ConfiguracionPuntos, MovimientoPuntos, TipoMovimientoPuntos  # noqa: F401
from app.models.rbac import Permission, Role, RolePermission, User, UserRole  # noqa: F401
from app.models.tarifas import TarifaBase  # noqa: F401
from app.models.terminos import TerminosCondiciones  # noqa: F401
