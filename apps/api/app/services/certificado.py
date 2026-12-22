"""Generación del certificado de impresión en PDF (uno por pedido ENTREGADO).

Usa reportlab directo (sin plantilla HTML): es un documento de una sola
página, no vale la pena otra dependencia para eso.
"""
import io
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import cm
from reportlab.pdfgen import canvas

from app.models.comercial import Pedido
from app.models.produccion import OrdenTaller

AZUL_TECH = colors.HexColor("#1D4ED8")
GRIS_TEXTO = colors.HexColor("#334155")

_LOGO_PATH = Path(__file__).resolve().parent.parent / "static" / "logo.jpg"


def _materiales_usados(ordenes: list[OrdenTaller]) -> str:
    materiales = [o.material_usado for o in ordenes if o.material_usado]
    if not materiales:
        return "No especificado"
    vistos: list[str] = []
    for material in materiales:
        if material not in vistos:
            vistos.append(material)
    return ", ".join(vistos)


def generar_certificado_pdf(pedido: Pedido, ordenes_taller: list[OrdenTaller]) -> bytes:
    buffer = io.BytesIO()
    pagina = canvas.Canvas(buffer, pagesize=letter)
    ancho, alto = letter

    if _LOGO_PATH.exists():
        pagina.drawImage(
            str(_LOGO_PATH),
            ancho / 2 - 1.5 * cm,
            alto - 4 * cm,
            width=3 * cm,
            height=3 * cm,
            preserveAspectRatio=True,
            mask="auto",
        )

    pagina.setFillColor(AZUL_TECH)
    pagina.setFont("Helvetica-Bold", 22)
    pagina.drawCentredString(ancho / 2, alto - 5.3 * cm, "Certificado de impresión")

    pagina.setFillColor(GRIS_TEXTO)
    pagina.setFont("Helvetica", 12)
    pagina.drawCentredString(ancho / 2, alto - 6.1 * cm, "Llita.3D — Impresión 3D a pedido")

    pagina.setStrokeColor(AZUL_TECH)
    pagina.setLineWidth(1)
    pagina.line(3 * cm, alto - 6.6 * cm, ancho - 3 * cm, alto - 6.6 * cm)

    y = alto - 8 * cm
    fecha_entrega = next(
        (e.fecha for e in reversed(pedido.historial) if e.estado.value == "ENTREGADO"),
        pedido.historial[-1].fecha if pedido.historial else None,
    )

    filas = [
        ("Cliente", pedido.cliente.nombre),
        ("Pedido", pedido.referencia),
        ("Producto", f"{pedido.producto_nombre} (x{pedido.cantidad})"),
        ("Material utilizado", _materiales_usados(ordenes_taller)),
        ("Fecha de entrega", fecha_entrega.strftime("%d-%m-%Y") if fecha_entrega else "No registrada"),
    ]

    pagina.setFont("Helvetica-Bold", 11)
    for etiqueta, valor in filas:
        pagina.setFillColor(GRIS_TEXTO)
        pagina.setFont("Helvetica-Bold", 11)
        pagina.drawString(3 * cm, y, f"{etiqueta}:")
        pagina.setFont("Helvetica", 11)
        pagina.drawString(7 * cm, y, str(valor))
        y -= 0.9 * cm

    y -= 1 * cm
    pagina.setFillColor(AZUL_TECH)
    pagina.setFont("Helvetica-Bold", 13)
    pagina.drawCentredString(ancho / 2, y, "✓ Verificado por Llita.3D")
    pagina.setFillColor(GRIS_TEXTO)
    pagina.setFont("Helvetica-Oblique", 9)
    pagina.drawCentredString(
        ancho / 2, y - 0.7 * cm, "Este certificado confirma la entrega e impresión del pedido indicado."
    )

    pagina.showPage()
    pagina.save()
    return buffer.getvalue()
