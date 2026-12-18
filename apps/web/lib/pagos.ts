import type { MetodoPago, Pedido } from "./estados";
import { METODOS_PAGO_HABILITADOS } from "./estados";

const DATOS_TRANSFERENCIA = {
  banco: "Mercado Pago",
  tipoCuenta: "Cuenta Vista",
  numeroCuenta: "1071827240",
  titular: "Angella Javiera Sánchez López",
  rut: "20.776.101-K",
  email: "angellasanchez220@gmail.com",
};

export type ResultadoPago = {
  referencia: string;
  instrucciones: string;
};

// Punto único de integración de pago. Hoy solo resuelve la transferencia
// bancaria manual (RN pendiente: no hay pasarela contratada ni credenciales).
//
// TODO(pasarela real): cuando se cuente con RUT/razón social y credenciales,
// reemplazar las ramas WEBPAY/MERCADOPAGO por la llamada real al SDK de
// Transbank WebPay Plus o al SDK de Mercado Pago (crear transacción/preferencia,
// redirigir al cliente y confirmar el pago por webhook en vez de manualmente
// desde /admin). La función debe seguir devolviendo ResultadoPago para no
// tener que tocar el resto del flujo de checkout.
export function procesarPago(pedido: Pedido, metodo: MetodoPago): ResultadoPago {
  if (!METODOS_PAGO_HABILITADOS.includes(metodo)) {
    throw new Error("Este método de pago todavía no está disponible.");
  }
  if (pedido.total == null) {
    throw new Error("El pedido no tiene un total definido.");
  }

  switch (metodo) {
    case "TRANSFERENCIA": {
      const referencia = `PAG-${pedido.referencia}`;
      const instrucciones = [
        `Transfiere $${pedido.total.toLocaleString("es-CL")} a la siguiente cuenta:`,
        `Banco: ${DATOS_TRANSFERENCIA.banco}`,
        `Tipo de cuenta: ${DATOS_TRANSFERENCIA.tipoCuenta}`,
        `Número de cuenta: ${DATOS_TRANSFERENCIA.numeroCuenta}`,
        `Titular: ${DATOS_TRANSFERENCIA.titular}`,
        `RUT: ${DATOS_TRANSFERENCIA.rut}`,
        `Envía el comprobante a ${DATOS_TRANSFERENCIA.email} indicando la referencia ${referencia}.`,
      ].join("\n");
      return { referencia, instrucciones };
    }
    case "WEBPAY":
    case "MERCADOPAGO":
      throw new Error("Este método de pago todavía no está disponible.");
  }
}
