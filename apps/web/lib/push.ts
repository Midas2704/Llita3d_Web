import { apiFetch } from "./apiClient";
import { obtenerTokenCliente } from "./session";

export type PushSubscriptionJSON = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

export async function guardarPushSubscription(suscripcion: PushSubscriptionJSON): Promise<void> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("No autenticado.");
  await apiFetch<void>("/clientes/push-subscription", { method: "POST", token, body: suscripcion });
}

export async function eliminarPushSubscription(endpoint: string): Promise<void> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("No autenticado.");
  await apiFetch<void>("/clientes/push-subscription", { method: "DELETE", token, body: { endpoint } });
}
