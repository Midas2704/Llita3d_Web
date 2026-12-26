import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_cliente, require_roles
from app.core.config import settings
from app.db.base import get_db
from app.models.comercial import Cliente, FotoCliente, Pedido
from app.models.rbac import RoleName
from app.schemas.ugc import ActualizarFotoClienteRequest, FotoClienteResponse

router = APIRouter(tags=["ugc"])

ROLES_UGC = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.MARKETING)

EXTENSIONES_PERMITIDAS = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
TAMANO_MAXIMO_BYTES = 8 * 1024 * 1024


def _directorio_imagenes() -> Path:
    directorio = Path(settings.upload_dir) / "ugc"
    directorio.mkdir(parents=True, exist_ok=True)
    return directorio


def _guardar_imagen(archivo: UploadFile, contenido: bytes) -> str:
    extension = EXTENSIONES_PERMITIDAS.get(archivo.content_type or "")
    if extension is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Formato de imagen no soportado (solo JPG, PNG o WEBP)."
        )
    if len(contenido) > TAMANO_MAXIMO_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La imagen supera el tamaño máximo de 8 MB.")

    nombre = f"{uuid.uuid4()}{extension}"
    ruta = _directorio_imagenes() / nombre
    ruta.write_bytes(contenido)
    return f"/uploads/ugc/{nombre}"


def _foto_o_404(db: Session, foto_id: str) -> FotoCliente:
    try:
        id_valido = uuid.UUID(foto_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Foto no encontrada") from exc
    foto = db.get(FotoCliente, id_valido)
    if foto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Foto no encontrada")
    return foto


# --- Cliente autenticado (/mi-cuenta) ---------------------------------------


@router.get("/clientes/mis-fotos", response_model=list[FotoClienteResponse])
def listar_mis_fotos(
    cliente: Cliente = Depends(get_current_cliente), db: Session = Depends(get_db)
) -> list[FotoClienteResponse]:
    stmt = (
        select(FotoCliente)
        .where(FotoCliente.cliente_id == cliente.id)
        .order_by(FotoCliente.creado_en.desc())
    )
    fotos = db.scalars(stmt).all()
    return [FotoClienteResponse.from_model(f) for f in fotos]


@router.post("/clientes/mis-fotos", response_model=FotoClienteResponse, status_code=201)
async def subir_mi_foto(
    descripcion: str = Form(default=""),
    pedido_id: str | None = Form(default=None),
    foto: UploadFile = File(...),
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> FotoClienteResponse:
    pedido_uuid: uuid.UUID | None = None
    if pedido_id:
        try:
            pedido_uuid = uuid.UUID(pedido_id)
        except ValueError as exc:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Pedido inválido.") from exc
        pedido = db.get(Pedido, pedido_uuid)
        if pedido is None or pedido.cliente_id != cliente.id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")

    contenido = await foto.read()
    foto_url = _guardar_imagen(foto, contenido)

    nueva = FotoCliente(
        cliente_id=cliente.id,
        pedido_id=pedido_uuid,
        foto_url=foto_url,
        descripcion=descripcion,
        visible=False,
    )
    db.add(nueva)
    db.commit()
    db.refresh(nueva)
    return FotoClienteResponse.from_model(nueva)


@router.delete("/clientes/mis-fotos/{foto_id}", status_code=204)
def eliminar_mi_foto(
    foto_id: str, cliente: Cliente = Depends(get_current_cliente), db: Session = Depends(get_db)
) -> None:
    foto = _foto_o_404(db, foto_id)
    if foto.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Foto no encontrada")
    db.delete(foto)
    db.commit()


# --- Público (/galeria) ------------------------------------------------------


@router.get("/ugc/fotos", response_model=list[FotoClienteResponse])
def listar_fotos_publicas(
    limite: int = 60, db: Session = Depends(get_db)
) -> list[FotoClienteResponse]:
    stmt = (
        select(FotoCliente)
        .where(FotoCliente.visible.is_(True))
        .order_by(FotoCliente.creado_en.desc())
        .limit(min(limite, 100))
    )
    fotos = db.scalars(stmt).all()
    return [FotoClienteResponse.from_model(f) for f in fotos]


# --- Admin (/admin/ugc) ------------------------------------------------------


@router.get(
    "/admin/ugc", response_model=list[FotoClienteResponse], dependencies=[Depends(require_roles(*ROLES_UGC))]
)
def listar_admin(db: Session = Depends(get_db)) -> list[FotoClienteResponse]:
    stmt = select(FotoCliente, Cliente.nombre).join(Cliente, Cliente.id == FotoCliente.cliente_id)
    stmt = stmt.order_by(FotoCliente.creado_en.desc())
    filas = db.execute(stmt).all()
    return [FotoClienteResponse.from_model(foto, cliente_nombre=nombre) for foto, nombre in filas]


@router.patch(
    "/admin/ugc/{foto_id}",
    response_model=FotoClienteResponse,
    dependencies=[Depends(require_roles(*ROLES_UGC))],
)
def actualizar_admin(
    foto_id: str, payload: ActualizarFotoClienteRequest, db: Session = Depends(get_db)
) -> FotoClienteResponse:
    foto = _foto_o_404(db, foto_id)
    datos = payload.model_dump(exclude_unset=True)
    for campo, valor in datos.items():
        setattr(foto, campo, valor)
    db.commit()
    db.refresh(foto)
    cliente_nombre = db.scalar(select(Cliente.nombre).where(Cliente.id == foto.cliente_id))
    return FotoClienteResponse.from_model(foto, cliente_nombre=cliente_nombre)
