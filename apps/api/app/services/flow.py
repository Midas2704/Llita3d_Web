"""Integración con Flow.cl — pendiente de contratar (ver settings.flow_habilitado,
False mientras FLOW_API_KEY esté vacío: el checkout muestra "Próximamente").

TODO(flow real): cuando Jefa contrate Flow, implementar aquí la creación de
una orden de pago (Flow API "Payment/create") siguiendo el mismo patrón que
app.services.mercadopago: una función que reciba referencia/monto/back_urls
y devuelva la URL de pago, para que el router de pedidos solo tenga que
agregar un endpoint POST /{id}/pago/flow análogo a .../pago/mercadopago.
"""
