import { ETIQUETAS_METODO_PAGO, ETIQUETAS_TIPO_PAGO, urlArchivoApi, type Pago } from "@/lib/estados";

export default function PagoInfo({ pago }: { pago: Pago }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 text-sm">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">
          {ETIQUETAS_TIPO_PAGO[pago.tipo]} · {ETIQUETAS_METODO_PAGO[pago.metodo]}
        </h3>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            pago.confirmadoEn
              ? "bg-accent/15 text-accent"
              : "bg-warning/15 text-warning"
          }`}
        >
          {pago.confirmadoEn ? "Confirmado" : "Pendiente de confirmación"}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <dt className="text-muted-foreground">Monto</dt>
          <dd className="font-semibold">${pago.monto.toLocaleString("es-CL")}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Referencia</dt>
          <dd className="font-semibold">{pago.referencia}</dd>
        </div>
      </dl>

      <p className="mt-3 whitespace-pre-line rounded-lg bg-surface-elevated p-3 text-foreground/90">
        {pago.instrucciones}
      </p>

      {pago.confirmadoEn && (
        <p className="mt-3 text-xs text-muted-foreground">
          Confirmado el {new Date(pago.confirmadoEn).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" })}
          {pago.notaConfirmacion ? ` — ${pago.notaConfirmacion}` : ""}
        </p>
      )}

      {pago.comprobanteUrl && (
        <a
          href={urlArchivoApi(pago.comprobanteUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block text-xs font-semibold text-primary hover:underline"
        >
          Ver comprobante
        </a>
      )}
    </div>
  );
}
