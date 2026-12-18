"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MATERIALES_IMPRESION,
  calcularCotizacion,
  type ConfiguracionCalculadora,
  type MaterialImpresion,
} from "@/lib/estadosCalculadora";

const formatoClp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });

export default function CalculadoraPanel({ configInicial }: { configInicial: ConfiguracionCalculadora }) {
  const router = useRouter();

  // Sección 1: calcular una cotización puntual.
  const [material, setMaterial] = useState<MaterialImpresion>("PLA");
  const [gramosPieza, setGramosPieza] = useState("50");
  const [gramosSoporte, setGramosSoporte] = useState("5");
  const [horasImpresion, setHorasImpresion] = useState("3");

  // Sección 2: configuración de costos (precio por gramo de cada material,
  // costo hora máquina, electricidad y % de overhead/ganancia). La sección 1
  // recalcula en vivo con estos mismos valores.
  const [config, setConfig] = useState(configInicial);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resultado = useMemo(
    () =>
      calcularCotizacion(config, {
        material,
        gramosPieza: Number(gramosPieza) || 0,
        gramosSoporte: Number(gramosSoporte) || 0,
        horasImpresion: Number(horasImpresion) || 0,
      }),
    [config, material, gramosPieza, gramosSoporte, horasImpresion],
  );

  function actualizarPrecioMaterial(m: MaterialImpresion, valor: string) {
    setConfig((c) => ({
      ...c,
      materiales: c.materiales.map((item) => (item.material === m ? { ...item, precioGramoClp: Number(valor) || 0 } : item)),
    }));
  }

  async function guardarConfiguracion() {
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      const res = await fetch("/api/admin/calculadora", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar la configuración.");
        return;
      }
      setConfig(data.config);
      setMensaje("Configuración guardada.");
      router.refresh();
    } catch {
      setError("No pudimos guardar la configuración. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <section className="rounded-xl border border-border p-4">
        <h2 className="text-lg font-semibold">Calcular cotización</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ingresa los gramos usados y el tiempo de impresión para obtener el costo base y el precio sugerido.
        </p>

        <div className="mt-4 space-y-4">
          <label className="block text-sm font-medium">
            Material
            <select
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={material}
              onChange={(e) => setMaterial(e.target.value as MaterialImpresion)}
            >
              {MATERIALES_IMPRESION.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Gramos de la pieza
              <input
                type="number"
                min={0}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={gramosPieza}
                onChange={(e) => setGramosPieza(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium">
              Gramos de soportes
              <input
                type="number"
                min={0}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={gramosSoporte}
                onChange={(e) => setGramosSoporte(e.target.value)}
              />
            </label>
          </div>

          <label className="block text-sm font-medium">
            Tiempo estimado de impresión (horas)
            <input
              type="number"
              min={0}
              step={0.1}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={horasImpresion}
              onChange={(e) => setHorasImpresion(e.target.value)}
            />
          </label>
        </div>

        <dl className="mt-6 space-y-2 rounded-lg bg-surface p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Costo material</dt>
            <dd>{formatoClp.format(resultado.costoMaterial)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Costo máquina</dt>
            <dd>{formatoClp.format(resultado.costoMaquina)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Costo electricidad</dt>
            <dd>{formatoClp.format(resultado.costoElectricidad)}</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2 font-semibold">
            <dt>Costo base</dt>
            <dd>{formatoClp.format(resultado.costoBase)}</dd>
          </div>
          <div className="flex justify-between text-base font-bold text-primary">
            <dt>Precio sugerido al cliente</dt>
            <dd>{formatoClp.format(resultado.precioSugerido)}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border p-4">
        <h2 className="text-lg font-semibold">Configuración de costos</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Precio por gramo de cada material, costo de la hora de máquina, electricidad y % de ganancia.
        </p>

        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        {mensaje && <p className="mt-3 text-sm text-primary">{mensaje}</p>}

        <div className="mt-4 space-y-2">
          {config.materiales.map((item) => (
            <label key={item.material} className="flex items-center justify-between gap-3 text-sm font-medium">
              {item.material}
              <span className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  className="w-28 rounded-lg border border-border bg-surface px-3 py-1.5 text-right outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                  value={item.precioGramoClp}
                  onChange={(e) => actualizarPrecioMaterial(item.material, e.target.value)}
                />
                <span className="text-xs text-muted-foreground">CLP/g</span>
              </span>
            </label>
          ))}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Costo hora máquina (CLP)
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={config.parametros.costoHoraMaquinaClp}
              onChange={(e) =>
                setConfig((c) => ({ ...c, parametros: { ...c.parametros, costoHoraMaquinaClp: Number(e.target.value) || 0 } }))
              }
            />
          </label>
          <label className="block text-sm font-medium">
            Precio kWh (CLP)
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={config.parametros.costoKwhClp}
              onChange={(e) =>
                setConfig((c) => ({ ...c, parametros: { ...c.parametros, costoKwhClp: Number(e.target.value) || 0 } }))
              }
            />
          </label>
          <label className="block text-sm font-medium">
            Potencia máquina (kW)
            <input
              type="number"
              min={0}
              step={0.01}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={config.parametros.potenciaMaquinaKw}
              onChange={(e) =>
                setConfig((c) => ({ ...c, parametros: { ...c.parametros, potenciaMaquinaKw: Number(e.target.value) || 0 } }))
              }
            />
          </label>
          <label className="block text-sm font-medium">
            Overhead / ganancia (%)
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={config.parametros.overheadPct}
              onChange={(e) =>
                setConfig((c) => ({ ...c, parametros: { ...c.parametros, overheadPct: Number(e.target.value) || 0 } }))
              }
            />
          </label>
        </div>

        <button
          type="button"
          onClick={guardarConfiguracion}
          disabled={guardando}
          className="mt-6 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
        >
          {guardando ? "Guardando..." : "Guardar configuración"}
        </button>
      </section>
    </div>
  );
}
