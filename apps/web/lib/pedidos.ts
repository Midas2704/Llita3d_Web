import { apiFetch, apiFetchForm, ApiError } from "./apiClient";
import { obtenerTokenCliente, obtenerTokenStaff } from "./session";
import {
  ESTADOS_PEDIDO,
  ETIQUETAS_ESTADO,
  type Cuota,
  type EstadoPedido,
  type EventoHistorial,
  type ItemPedido,
  type MetodoPago,
  type OpcionesPago,
  type Pedido,
  type PedidoTracking,
} from "./estados";

export { ESTADOS_PEDIDO, ETIQUETAS_ESTADO };
export type { Cuota, EstadoPedido, EventoHistorial, ItemPedido, Pedido, PedidoTracking };

// Público, sin login: para la página /pedido/[token].
export async function obtenerPedidoPorToken(token: string): Promise<PedidoTracking | undefined> {
  try {
    return await apiFetch<PedidoTracking>(`/pedidos/track/${token}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function listarPedidos(
  etiqueta?: string,
  ordenPor?: "fecha_desc" | "fecha_asc" | "prioridad_desc",
): Promise<Pedido[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<Pedido[]>("/pedidos", {
      token,
      params: { etiqueta: etiqueta || undefined, orden_por: ordenPor },
    });
  } catch {
    return [];
  }
}

// Se usa tanto desde el panel admin (viendo los pedidos de un cliente
// cualquiera, con sesión de staff) como desde el portal cliente (viendo los
// propios, con sesión de cliente): se intenta con la sesión que haya activa.
export async function listarPedidosDeCliente(email: string): Promise<Pedido[]> {
  const staffToken = await obtenerTokenStaff();
  try {
    if (staffToken) {
      return await apiFetch<Pedido[]>("/pedidos", { token: staffToken, params: { cliente_email: email } });
    }
    const clienteToken = await obtenerTokenCliente();
    if (clienteToken) {
      return await apiFetch<Pedido[]>("/pedidos/mias", { token: clienteToken });
    }
    return [];
  } catch {
    return [];
  }
}

export async function obtenerPedido(id: string): Promise<Pedido | undefined> {
  const staffToken = await obtenerTokenStaff();
  const clienteToken = staffToken ? undefined : await obtenerTokenCliente();
  const token = staffToken ?? clienteToken;
  if (!token) return undefined;
  try {
    return await apiFetch<Pedido>(`/pedidos/${id}`, { token });
  } catch {
    return undefined;
  }
}

export async function actualizarPrioridadPedido(id: string, prioridad: number): Promise<Pedido | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Pedido>(`/pedidos/${id}/prioridad`, { method: "PATCH", token, body: { prioridad } });
}

export async function actualizarEstadoPedido(
  id: string,
  estado: EstadoPedido,
  nota?: string,
  total?: number | null,
): Promise<Pedido | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Pedido>(`/pedidos/${id}/estado`, {
    method: "PATCH",
    token,
    body: { estado, nota, total: total ?? undefined },
  });
}

// Etiquetas libres (evento/club/campaña) para agrupar pedidos, editables
// desde /admin/pedidos/[id] y /admin/pedidos (ver filtro por etiqueta).
export async function actualizarEtiquetasPedido(
  id: string,
  etiquetas: string[],
): Promise<Pedido | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Pedido>(`/pedidos/${id}/etiquetas`, {
    method: "PUT",
    token,
    body: { etiquetas },
  });
}

// Checkout del cliente (E05): solo se puede iniciar pago sobre una cotización
// ya aprobada (estado COTIZADO, con total fijado por el COMERCIAL).
export async function iniciarPago(id: string, _clienteEmail: string, metodo: MetodoPago): Promise<Pedido> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("Pedido no encontrado.");
  return apiFetch<Pedido>(`/pedidos/${id}/pago`, { method: "POST", token, body: { metodo } });
}

// Precio final por cada medio de pago (transferencia con descuento, ver
// apps/api .../pedidos.py: GET /pedidos/{id}/pago/opciones).
export async function obtenerOpcionesPago(id: string): Promise<OpcionesPago | undefined> {
  const token = await obtenerTokenCliente();
  if (!token) return undefined;
  try {
    return await apiFetch<OpcionesPago>(`/pedidos/${id}/pago/opciones`, { token });
  } catch {
    return undefined;
  }
}

// Pago en cuotas (pedidos grandes): si el pedido es elegible (ver
// GET /pedidos/{id}/cuotas/opciones), el cliente elige pagar en N cuotas en
// vez de completo. Solo se puede hacer una vez, antes de iniciar cualquier
// pago (ver apps/api .../pedidos.py: POST /pedidos/{id}/cuotas).
export async function obtenerElegibilidadCuotas(
  id: string,
): Promise<{ elegible: boolean; cuotasMinimas: number; cuotasMaximas: number } | undefined> {
  const token = await obtenerTokenCliente();
  if (!token) return undefined;
  try {
    return await apiFetch<{ elegible: boolean; cuotasMinimas: number; cuotasMaximas: number }>(
      `/pedidos/${id}/cuotas/opciones`,
      { token },
    );
  } catch {
    return undefined;
  }
}

export async function crearPlanCuotas(id: string, numeroCuotas: number): Promise<Pedido> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<Pedido>(`/pedidos/${id}/cuotas`, { method: "POST", token, body: { numeroCuotas } });
}

// Checkout del cliente: elegir región de envío (o retiro en taller, regionEnvio
// null) antes de pagar. El costo de envío se suma al total en el backend
// (ver GET /pedidos/{id}/pago/opciones).
export async function actualizarEnvioPedido(id: string, regionEnvio: string | null): Promise<Pedido> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<Pedido>(`/pedidos/${id}/envio`, { method: "PATCH", token, body: { regionEnvio } });
}

// Mercado Pago (Checkout Pro): crea la preferencia en el backend y devuelve
// el link al que hay que redirigir al cliente para que pague.
export async function iniciarPagoMercadoPago(id: string): Promise<string> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("No autenticado.");
  const respuesta = await apiFetch<{ initPoint: string }>(`/pedidos/${id}/pago/mercadopago`, {
    method: "POST",
    token,
  });
  return respuesta.initPoint;
}

// Confirmación de pago recibido (E05): la hace el equipo (COMERCIAL/FINANZAS)
// desde /admin. Exige un comprobante (captura de la transferencia, etc.)
// para constatar el pago antes de confirmarlo.
export async function confirmarPago(
  id: string,
  comprobante: File,
  nota?: string,
): Promise<Pedido | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  const formData = new FormData();
  formData.append("comprobante", comprobante);
  if (nota) formData.append("nota", nota);
  return apiFetchForm<Pedido>(`/pedidos/${id}/confirmar-pago`, formData, { token });
}

// Jefa registra un pago que recibió fuera de la plataforma (WhatsApp,
// transferencia directa acordada por fuera): cualquier monto, con
// comprobante obligatorio. No bloquea avanzar el pedido de etapa aunque no
// haya ningún pago registrado todavía.
export async function registrarPagoManual(
  id: string,
  datos: { monto: number; comprobante: File; metodo?: MetodoPago; nota?: string },
): Promise<Pedido | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  const formData = new FormData();
  formData.append("monto", String(datos.monto));
  formData.append("comprobante", datos.comprobante);
  if (datos.metodo) formData.append("metodo", datos.metodo);
  if (datos.nota) formData.append("nota", datos.nota);
  return apiFetchForm<Pedido>(`/pedidos/${id}/pagos/manual`, formData, { token });
}

// Staff (COMERCIAL/SUPERADMIN/ATENCION_CLIENTE/FINANZAS): registra un pedido
// nuevo para un cliente ya existente.
export async function crearPedido(datos: {
  clienteEmail: string;
  productoSlug: string;
  productoNombre: string;
  cantidad: number;
}): Promise<Pedido | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Pedido>("/pedidos", { method: "POST", token, body: datos });
}

// Compra inmediata desde /tienda (sin cotización): el precio ya es conocido,
// así que el pedido nace directo en estado COTIZADO y queda listo para pago.
export async function comprarDirecto(datos: {
  productoSlug: string;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
}): Promise<Pedido> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("Debes iniciar sesión para comprar.");
  return apiFetch<Pedido>("/pedidos/compra-directa", { method: "POST", token, body: datos });
}

// Checkout del carrito (/carrito): un solo pedido con uno o más productos
// distintos (ver POST /pedidos/compra-carrito en apps/api).
export async function comprarCarrito(
  items: Array<{ productoSlug: string; productoNombre: string; cantidad: number; precioUnitario: number }>,
  puntosACanjear?: number,
): Promise<Pedido> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("Debes iniciar sesión para comprar.");
  return apiFetch<Pedido>("/pedidos/compra-carrito", {
    method: "POST",
    token,
    body: { items, puntosACanjear: puntosACanjear || undefined },
  });
}

// El cliente confirma que recibió su pedido (LISTO -> ENTREGADO), lo que
// habilita la calificación.
export async function marcarPedidoRecibido(id: string): Promise<Pedido> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<Pedido>(`/pedidos/${id}/recibir`, { method: "POST", token });
}

export async function calificarPedido(
  id: string,
  estrellas: number,
  comentario?: string,
): Promise<Pedido> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<Pedido>(`/pedidos/${id}/calificar`, {
    method: "POST",
    token,
    body: { estrellas, comentario: comentario || undefined },
  });
}
