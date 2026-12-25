#!/bin/sh
# Docker crea el volumen nombrado "api_uploads" (montado en /app/uploads) de
# dueño root la primera vez que lo ve, sin importar el dueño que tenga esa
# carpeta en la imagen. Como el proceso corre como "appuser" (ver Dockerfile),
# eso bloqueaba cualquier subida de archivo (portafolio, comprobantes, marca,
# nosotros) con un error 500 genérico. Arreglamos el dueño acá, como root, en
# cada arranque del contenedor (cubre tanto un volumen nuevo como uno ya
# desplegado con el permiso incorrecto) y recién ahí bajamos privilegios.
set -e

mkdir -p /app/uploads
chown -R appuser:appuser /app/uploads

exec su -s /bin/sh -c "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2" appuser
