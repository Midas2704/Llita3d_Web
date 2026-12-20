import { ExternalLink } from "lucide-react";

export default function AnaliticaWeb({ activo }: { activo: boolean }) {
  return (
    <div className="mt-8 rounded-2xl border border-border p-5">
      <h2 className="text-lg font-semibold">Analítica web</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Tráfico, visitas y comportamiento de los visitantes del sitio (de dónde vienen, qué páginas ven, en qué
        dispositivo). Esto no se calcula aquí: lo mide Google Analytics, una herramienta externa y gratuita de
        Google.
      </p>

      <div className="mt-4 rounded-xl border border-border bg-surface/40 p-4 text-sm">
        {activo ? (
          <p className="text-emerald-400">
            Google Analytics está activo en el sitio. Los datos se ven directamente en tu cuenta de Google Analytics.
          </p>
        ) : (
          <div className="space-y-2 text-muted-foreground">
            <p className="font-medium text-foreground">Google Analytics todavía no está conectado.</p>
            <p>Para activarlo:</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Entra a analytics.google.com con tu cuenta de Google.</li>
              <li>Crea una propiedad nueva para llita3d.cl (tipo &quot;Web&quot;, GA4).</li>
              <li>
                Copia el &quot;ID de medición&quot; que te da (con formato <code>G-XXXXXXXXXX</code>).
              </li>
              <li>
                Pégalo en la variable <code>NEXT_PUBLIC_GA_MEASUREMENT_ID</code> del <code>.env</code> del servidor y
                vuelve a desplegar el sitio.
              </li>
            </ol>
          </div>
        )}
      </div>

      <a
        href="https://analytics.google.com"
        target="_blank"
        rel="noreferrer noopener"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        Abrir Google Analytics
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
  );
}
