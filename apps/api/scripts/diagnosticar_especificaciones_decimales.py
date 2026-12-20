"""Diagnóstico de solo lectura para detectar productos del catálogo cuyas
especificaciones/personalización/colores podrían haber quedado divididos
por error en un valor decimal con coma, por el bug reportado por Jefa
(antes de este fix, el admin separaba por coma en vez de por línea, así
que "Grosor 0,5 cm" se guardaba como dos entradas: "Grosor 0" y "5 cm").

Este script NUNCA modifica datos: solo imprime un reporte. Si encuentra
candidatos, hay que revisarlos a mano (o escribir una migración de
corrección aparte) — no se "arreglan" automáticamente para no fusionar mal
dos registros ambiguos.

Uso:
    docker compose exec api python -m scripts.diagnosticar_especificaciones_decimales
"""
import re

from sqlalchemy import select

from app.db.base import SessionLocal
from app.models.catalogo import ProductoCatalogo

#: Una entrada que es solo un número (con o sin unidad) y la anterior termina
#: en un número suelto sin unidad -> probablemente un valor decimal partido
#: por una coma, ej. ["Grosor 0", "5 cm"] en vez de ["Grosor 0,5 cm"].
PATRON_NUMERO_SUELTO_AL_FINAL = re.compile(r"\b\d+$")
PATRON_EMPIEZA_CON_NUMERO = re.compile(r"^\s*\d+(\s*[a-zA-Z%]+)?\s*$")


def detectar_sospechosos(valores: list[str]) -> list[str]:
    """Devuelve mensajes describiendo pares de entradas consecutivas que
    probablemente deberían ser una sola especificación con decimal."""
    sospechas: list[str] = []
    for anterior, actual in zip(valores, valores[1:]):
        if PATRON_NUMERO_SUELTO_AL_FINAL.search(anterior) and PATRON_EMPIEZA_CON_NUMERO.match(actual):
            sospechas.append(f'"{anterior}" + "{actual}" -> ¿debería ser "{anterior},{actual.strip()}"?')
    return sospechas


def main() -> None:
    db = SessionLocal()
    try:
        productos = db.scalars(select(ProductoCatalogo).order_by(ProductoCatalogo.slug)).all()
        encontrados = 0
        for producto in productos:
            reportes: list[str] = []
            for campo, valores in (
                ("especificaciones", producto.especificaciones),
                ("personalizacion", producto.personalizacion),
                ("colores", producto.colores),
            ):
                for sospecha in detectar_sospechosos(valores or []):
                    reportes.append(f"  [{campo}] {sospecha}")
            if reportes:
                encontrados += 1
                print(f"Producto sospechoso: {producto.slug} ({producto.nombre})")
                for linea in reportes:
                    print(linea)
                print()

        if encontrados == 0:
            print(
                "Sin hallazgos: ningún producto tiene especificaciones/personalización/colores con el "
                "patrón de decimal partido por coma."
            )
        else:
            print(
                f"Se encontraron {encontrados} producto(s) sospechoso(s). Este script no modificó nada: "
                "revisa cada caso a mano y, si corresponde, corrígelo desde /admin/catalogo (ahora el "
                "formulario separa por línea, no por coma) o con una migración de corrección puntual."
            )
    finally:
        db.close()


if __name__ == "__main__":
    main()
