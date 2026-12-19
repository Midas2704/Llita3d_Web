"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { urlImagenMarca, type ConfiguracionMarca } from "@/lib/marcaCliente";

type Estado = { tipo: "idle" } | { tipo: "ok"; mensaje: string } | { tipo: "error"; mensaje: string };

const REDES_CONOCIDAS: { clave: string; etiqueta: string }[] = [
  { clave: "instagram", etiqueta: "Instagram" },
  { clave: "facebook", etiqueta: "Facebook" },
  { clave: "tiktok", etiqueta: "TikTok" },
];

function CampoImagen({
  etiqueta,
  ayuda,
  urlActual,
  endpoint,
  onSubida,
}: {
  etiqueta: string;
  ayuda: string;
  urlActual: string | null;
  endpoint: string;
  onSubida: (config: ConfiguracionMarca) => void;
}) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function subir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    const formData = new FormData();
    formData.set("imagen", archivo);
    setSubiendo(true);
    setError(null);
    try {
      const res = await fetch(endpoint, { method: "PUT", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo subir la imagen.");
        return;
      }
      onSubida(data.configuracion);
    } catch {
      setError("No se pudo subir la imagen. Revisa tu conexión.");
    } finally {
      setSubiendo(false);
      e.target.value = "";
    }
  }

  return (
    <div className="flex items-center gap-4 rounded-lg border border-border p-3">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-elevated">
        {urlActual ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={urlImagenMarca(urlActual)} alt={etiqueta} className="h-full w-full object-cover" />
        ) : (
          <span className="text-xs text-muted-foreground">Sin imagen</span>
        )}
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium">{etiqueta}</p>
        <p className="text-xs text-muted-foreground">{ayuda}</p>
        <label className="mt-2 inline-block cursor-pointer rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary">
          {subiendo ? "Subiendo..." : "Cambiar imagen"}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/x-icon" className="hidden" onChange={subir} disabled={subiendo} />
        </label>
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </div>
    </div>
  );
}

function GaleriaHero({
  imagenesHero,
  onCambio,
}: {
  imagenesHero: string[];
  onCambio: (imagenesHero: string[]) => void;
}) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function subir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    const formData = new FormData();
    formData.set("imagen", archivo);
    setSubiendo(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/configuracion/marca/hero", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo subir la imagen.");
        return;
      }
      onCambio(data.configuracion.imagenesHero);
    } catch {
      setError("No se pudo subir la imagen. Revisa tu conexión.");
    } finally {
      setSubiendo(false);
      e.target.value = "";
    }
  }

  async function guardarOrden(nuevoOrden: string[]) {
    onCambio(nuevoOrden);
    await fetch("/api/admin/configuracion/marca/hero", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imagenesHero: nuevoOrden }),
    });
  }

  function moverFoto(indice: number, direccion: -1 | 1) {
    const destino = indice + direccion;
    if (destino < 0 || destino >= imagenesHero.length) return;
    const copia = [...imagenesHero];
    [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
    guardarOrden(copia);
  }

  function quitarFoto(indice: number) {
    guardarOrden(imagenesHero.filter((_, i) => i !== indice));
  }

  return (
    <div className="space-y-3 rounded-lg border border-border p-3">
      <div>
        <p className="text-sm font-medium">Fotos promocionales del Hero</p>
        <p className="text-xs text-muted-foreground">
          Se muestran en un carrusel en el espacio derecho de la portada. Sin fotos, se muestra la animación del
          isotipo por defecto. Máximo 10 fotos.
        </p>
      </div>

      {imagenesHero.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {imagenesHero.map((url, i) => (
            <li key={url} className="relative overflow-hidden rounded-lg border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlImagenMarca(url)} alt={`Foto Hero ${i + 1}`} className="h-24 w-full object-cover" />
              <div className="flex items-center justify-between bg-surface-elevated px-1.5 py-1">
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => moverFoto(i, -1)}
                    className="rounded px-1.5 text-xs disabled:opacity-30"
                    aria-label="Mover antes"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={i === imagenesHero.length - 1}
                    onClick={() => moverFoto(i, 1)}
                    className="rounded px-1.5 text-xs disabled:opacity-30"
                    aria-label="Mover después"
                  >
                    →
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => quitarFoto(i)}
                  className="rounded px-1.5 text-xs text-destructive"
                  aria-label="Quitar foto"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <label className="inline-block cursor-pointer rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary">
        {subiendo ? "Subiendo..." : "Agregar foto"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={subir}
          disabled={subiendo || imagenesHero.length >= 10}
        />
      </label>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export default function ConfiguracionMarcaForm({ configInicial }: { configInicial: ConfiguracionMarca }) {
  const router = useRouter();
  const [config, setConfig] = useState(configInicial);
  const [nombreNegocio, setNombreNegocio] = useState(configInicial.nombreNegocio);
  const [slogan, setSlogan] = useState(configInicial.slogan);
  const [whatsapp, setWhatsapp] = useState(configInicial.whatsapp);
  const [colorPrimario, setColorPrimario] = useState(configInicial.colorPrimario);
  const [colorAcento, setColorAcento] = useState(configInicial.colorAcento);
  const [redes, setRedes] = useState<Record<string, string>>(configInicial.redesSociales);
  const [guardando, setGuardando] = useState(false);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });

  function aplicarSubida(nuevaConfig: ConfiguracionMarca) {
    setConfig(nuevaConfig);
    router.refresh();
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/configuracion/marca", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombreNegocio,
          slogan,
          whatsapp,
          colorPrimario,
          colorAcento,
          redesSociales: Object.fromEntries(Object.entries(redes).filter(([, url]) => url.trim())),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No pudimos guardar la configuración." });
        return;
      }
      setConfig(data.configuracion);
      setEstado({ tipo: "ok", mensaje: "Configuración guardada. Los cambios se ven al recargar el sitio." });
      router.refresh();
    } catch {
      setEstado({ tipo: "error", mensaje: "No pudimos guardar la configuración. Revisa tu conexión." });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mt-6 max-w-2xl space-y-6">
      <div className="space-y-3">
        <p className="text-sm font-semibold">Imágenes</p>
        <CampoImagen
          etiqueta="Logo completo"
          ayuda="Usado como marca de agua de fondo del sitio."
          urlActual={config.urlLogo}
          endpoint="/api/admin/configuracion/marca/logo"
          onSubida={aplicarSubida}
        />
        <CampoImagen
          etiqueta="Isotipo / ícono"
          ayuda="Se muestra en el encabezado y el pie de página."
          urlActual={config.urlLogoIcon}
          endpoint="/api/admin/configuracion/marca/logo-icon"
          onSubida={aplicarSubida}
        />
        <CampoImagen
          etiqueta="Favicon"
          ayuda="Ícono que aparece en la pestaña del navegador."
          urlActual={config.urlFavicon}
          endpoint="/api/admin/configuracion/marca/favicon"
          onSubida={aplicarSubida}
        />
        <GaleriaHero
          imagenesHero={config.imagenesHero}
          onCambio={(imagenesHero) => setConfig((prev) => ({ ...prev, imagenesHero }))}
        />
      </div>

      <form onSubmit={guardar} className="space-y-4 rounded-xl border border-border p-4">
        {estado.tipo === "error" && (
          <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{estado.mensaje}</p>
        )}
        {estado.tipo === "ok" && (
          <p className="rounded-lg bg-success/10 p-3 text-sm text-success">{estado.mensaje}</p>
        )}

        <label className="block text-sm font-medium">
          Nombre del negocio
          <input
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={nombreNegocio}
            onChange={(e) => setNombreNegocio(e.target.value)}
            maxLength={120}
            required
          />
        </label>

        <label className="block text-sm font-medium">
          Slogan (se muestra en el inicio)
          <textarea
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={slogan}
            onChange={(e) => setSlogan(e.target.value)}
            maxLength={300}
            rows={2}
            required
          />
        </label>

        <label className="block text-sm font-medium">
          WhatsApp (solo números, con código de país)
          <input
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="56912345678"
            maxLength={20}
            required
          />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm font-medium">
            Color primario
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-surface"
                value={colorPrimario}
                onChange={(e) => setColorPrimario(e.target.value)}
              />
              <input
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={colorPrimario}
                onChange={(e) => setColorPrimario(e.target.value)}
                maxLength={7}
              />
            </div>
          </label>
          <label className="block text-sm font-medium">
            Color de acento
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-surface"
                value={colorAcento}
                onChange={(e) => setColorAcento(e.target.value)}
              />
              <input
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={colorAcento}
                onChange={(e) => setColorAcento(e.target.value)}
                maxLength={7}
              />
            </div>
          </label>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Redes sociales</p>
          {REDES_CONOCIDAS.map(({ clave, etiqueta }) => (
            <input
              key={clave}
              className="block w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              placeholder={`URL de ${etiqueta}`}
              value={redes[clave] ?? ""}
              onChange={(e) => setRedes((prev) => ({ ...prev, [clave]: e.target.value }))}
            />
          ))}
        </div>

        <button
          type="submit"
          disabled={guardando}
          className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
        >
          {guardando ? "Guardando..." : "Guardar"}
        </button>
      </form>
    </div>
  );
}
