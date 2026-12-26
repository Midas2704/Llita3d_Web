import { listarTarifasEnvioActivas } from "@/lib/tarifasEnvio";
import { construirCobertura } from "@/lib/envios/coberturaEnvios";
import MapaCobertura from "@/components/envios/MapaCobertura";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cobertura de envíos",
  description: "Regiones y comunas con envío a domicilio en Llita.3D, con precio base y tiempo estimado por zona.",
  alternates: { canonical: "/envios" },
};

function formatearCLP(valor: number): string {
  return valor.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
}

function formatearTiempo(minDias: number, maxDias: number): string {
  if (minDias === maxDias) return `${minDias} día${minDias === 1 ? "" : "s"} hábil${minDias === 1 ? "" : "es"}`;
  return `${minDias} a ${maxDias} días hábiles`;
}

export default async function EnviosPage() {
  const tarifas = await listarTarifasEnvioActivas();
  const { porRegion, comunasSinResolver } = construirCobertura(tarifas);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Envíos
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Cobertura de envíos</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Hacemos despachos a todo Chile por transportista, además del retiro sin costo en el taller. Pasa el mouse o
        toca una región del mapa para ver el precio base y el tiempo estimado de entrega. Los tiempos son una
        estimación referencial según la zona, no un plazo comprometido.
      </p>

      <div className="mt-10">
        <MapaCobertura cobertura={porRegion} />
      </div>

      <div className="mt-14">
        <h2 className="text-xl font-bold text-foreground">Detalle por región</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-surface-hover text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Región
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Envío desde
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Tiempo estimado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {porRegion.map(({ region, cubierta, precioDesde, tiempoEstimado }) => (
                <tr key={region.codigo}>
                  <th scope="row" className="px-4 py-3 font-medium text-foreground">
                    {region.nombre}
                  </th>
                  <td className="px-4 py-3">
                    {cubierta ? formatearCLP(precioDesde!) : <span className="text-muted-foreground">Por cotizar</span>}
                  </td>
                  <td className="px-4 py-3">
                    {cubierta ? (
                      formatearTiempo(tiempoEstimado.minDias, tiempoEstimado.maxDias)
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {comunasSinResolver.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl font-bold text-foreground">Tarifas por comuna</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Además de la tarifa general de su región, estas comunas tienen un precio de envío específico.
          </p>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead className="bg-surface-hover text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Comuna
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Precio de envío
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {comunasSinResolver.map(({ texto, precio, tarifa }) => (
                  <tr key={tarifa.id}>
                    <th scope="row" className="px-4 py-3 font-medium text-foreground">
                      {texto}
                    </th>
                    <td className="px-4 py-3">{formatearCLP(precio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
