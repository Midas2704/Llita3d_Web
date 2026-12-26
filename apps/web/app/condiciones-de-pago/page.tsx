import Link from "next/link";
import { CreditCard, PackageCheck, ShoppingBag } from "lucide-react";
import { obtenerCondicionesPagoPublicas } from "@/lib/condicionesPago";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Condiciones de pago — Llita.3D",
  description: "Cómo se paga una cotización personalizada y una compra en la tienda de Llita.3D.",
};

export default async function CondicionesDePagoPage() {
  const condiciones = await obtenerCondicionesPagoPublicas();
  const adelantoPct = condiciones ? Math.round(condiciones.adelantoPedidoPersonalizadoPct * 100) : 50;
  const saldoPct = 100 - adelantoPct;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Condiciones de pago
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">¿Cómo se paga tu pedido?</h1>

      {condiciones && (
        <p className="mt-4 text-muted-foreground">{condiciones.textoCondicionesPago}</p>
      )}

      <div className="mt-8 space-y-4">
        <div className="rounded-xl border border-border p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <CreditCard size={18} className="text-primary" aria-hidden />
            Pedidos personalizados (cotización)
          </h2>
          <ol className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              1. Te enviamos la cotización con el precio final. Al aprobarla, pagas un adelanto del{" "}
              <strong className="text-foreground">{adelantoPct}%</strong>.
            </li>
            <li>
              2. Con el adelanto confirmado, tu pedido entra a producción.
            </li>
            <li>
              3. El saldo restante (<strong className="text-foreground">{saldoPct}%</strong>) se paga
              cuando recibes el producto, no antes.
            </li>
          </ol>
        </div>

        <div className="rounded-xl border border-border p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <ShoppingBag size={18} className="text-primary" aria-hidden />
            Compras en la tienda
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Las compras de productos ya publicados en{" "}
            <Link href="/tienda" className="font-semibold text-primary hover:underline">
              /tienda
            </Link>{" "}
            se pagan 100% al momento de la compra, sin excepción.
          </p>
        </div>

        {condiciones?.cuotasHabilitado && (
          <div className="rounded-xl border border-border p-4">
            <h2 className="font-semibold">Pago en cuotas para pedidos grandes</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Si tu pedido supera los{" "}
              <strong className="text-foreground">
                ${Math.round(condiciones.cuotasMontoMinimo).toLocaleString("es-CL")}
              </strong>
              , puedes elegir pagarlo en hasta {condiciones.cuotasMaximas} cuotas en vez de completo,
              desde el checkout. Son cuotas manuales que coordinamos por WhatsApp/transferencia, sin
              cuotas de tarjeta de crédito.
            </p>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl bg-surface-elevated p-4 text-sm text-muted-foreground">
          <PackageCheck size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden />
          <p>
            Por ahora solo recibimos pagos por transferencia bancaria. Te enviaremos los datos y la
            referencia del pago al iniciar el pago desde tu cuenta.
          </p>
        </div>
      </div>
    </div>
  );
}
