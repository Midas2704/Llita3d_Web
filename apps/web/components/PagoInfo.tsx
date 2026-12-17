import { ETIQUETAS_METODO_PAGO, type Pago } from "@/lib/estados";

export default function PagoInfo({ pago }: { pago: Pago }) {
  return (
    <div className="rounded-xl border border-neutral-200 p-4 text-sm dark:border-neutral-800">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Pago · {ETIQUETAS_METODO_PAGO[pago.metodo]}</h3>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            pago.confirmadoEn
              ? "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300"
              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
          }`}
        >
          {pago.confirmadoEn ? "Confirmado" : "Pendiente de confirmación"}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <dt className="text-neutral-500">Monto</dt>
          <dd className="font-semibold">${pago.monto.toLocaleString("es-CL")}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Referencia</dt>
          <dd className="font-semibold">{pago.referencia}</dd>
        </div>
      </dl>

      <p className="mt-3 whitespace-pre-line rounded-lg bg-neutral-50 p-3 text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
        {pago.instrucciones}
      </p>

      {pago.confirmadoEn && (
        <p className="mt-3 text-xs text-neutral-500">
          Confirmado el {new Date(pago.confirmadoEn).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" })}
          {pago.notaConfirmacion ? ` — ${pago.notaConfirmacion}` : ""}
        </p>
      )}
    </div>
  );
}
