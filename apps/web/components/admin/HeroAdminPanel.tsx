"use client";

import { useEffect, useState } from "react";
import { urlImagenMarca, type ConfiguracionMarca, type MedioHero } from "@/lib/marcaCliente";

type Variante = "desktop" | "mobile";

type FotoGaleria = { url: string; alt: string; origen: "catalogo" | "portafolio" };

type Props = {
  config: ConfiguracionMarca;
  onCambio: (config: ConfiguracionMarca) => void;
};

function esUrlRemota(url: string): boolean {
  return !url.startsWith("data:");
}

function urlParaMostrar(url: string): string {
  return esUrlRemota(url) ? urlImagenMarca(url) : url;
}

export default function HeroAdminPanel({ config, onCambio }: Props) {
  const [variante, setVariante] = useState<Variante>("desktop");
  const [pestana, setPestana] = useState<"subir" | "subidas" | "catalogo-portafolio">("subir");
  const [medios, setMedios] = useState<MedioHero[]>([]);
  const [galeria, setGaleria] = useState<{ catalogo: FotoGaleria[]; portafolio: FotoGaleria[] }>({
    catalogo: [],
    portafolio: [],
  });
  const [cargandoGaleria, setCargandoGaleria] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [guardandoPresentacion, setGuardandoPresentacion] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<"escritorio" | "movil">("escritorio");

  const urlActual = variante === "desktop" ? config.heroImagenUrl : config.heroImagenMobilUrl;
  const altActual = variante === "desktop" ? config.heroImagenAlt : config.heroImagenMobilAlt;
  const [alt, setAlt] = useState(altActual ?? "");
  const [ajuste, setAjuste] = useState<"contain" | "cover">(config.heroAjuste);
  const [posicionX, setPosicionX] = useState(config.heroPosicionX);
  const [posicionY, setPosicionY] = useState(config.heroPosicionY);
  const [zoom, setZoom] = useState(config.heroZoom);

  useEffect(() => {
    setAlt(altActual ?? "");
  }, [altActual, variante]);

  async function cargarMedios() {
    const res = await fetch("/api/admin/configuracion/marca/hero/medios");
    const data = await res.json().catch(() => null);
    if (res.ok && data) setMedios(data.medios ?? []);
  }

  async function cargarGaleria() {
    setCargandoGaleria(true);
    try {
      const res = await fetch("/api/admin/configuracion/marca/hero/galeria");
      const data = await res.json().catch(() => null);
      if (res.ok && data) setGaleria({ catalogo: data.catalogo ?? [], portafolio: data.portafolio ?? [] });
    } finally {
      setCargandoGaleria(false);
    }
  }

  useEffect(() => {
    cargarMedios();
  }, []);

  useEffect(() => {
    if (pestana === "catalogo-portafolio" && galeria.catalogo.length === 0 && galeria.portafolio.length === 0) {
      cargarGaleria();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pestana]);

  async function asignar(url: string | null, altTexto: string | null) {
    setError(null);
    const res = await fetch("/api/admin/configuracion/marca/hero", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variante, url, alt: altTexto }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.error ?? "No se pudo actualizar la imagen de portada.");
      return;
    }
    onCambio(data.configuracion);
  }

  async function subir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setSubiendo(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.set("imagen", archivo);
      const res = await fetch("/api/admin/configuracion/marca/hero/subir", { method: "POST", body: formData });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "No se pudo subir la imagen.");
        return;
      }
      const medio: MedioHero = data.medio;
      setMedios((prev) => [medio, ...prev]);
      await asignar(medio.url, alt || null);
    } catch {
      setError("No se pudo subir la imagen. Revisa tu conexión.");
    } finally {
      setSubiendo(false);
      e.target.value = "";
    }
  }

  async function guardarPresentacion() {
    setGuardandoPresentacion(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/configuracion/marca/hero/presentacion", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ajuste, posicionX, posicionY, zoom }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "No se pudo guardar la presentación.");
        return;
      }
      onCambio(data.configuracion);
    } finally {
      setGuardandoPresentacion(false);
    }
  }

  const estiloPreview: React.CSSProperties = {
    objectFit: ajuste,
    objectPosition: `${posicionX}% ${posicionY}%`,
    transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
  };

  const urlMovilActual = config.heroImagenMobilUrl;
  const urlVistaPrevia =
    vistaPrevia === "movil" ? urlMovilActual || config.heroImagenUrl : config.heroImagenUrl;

  return (
    <div className="space-y-4 rounded-lg border border-border p-3">
      <div>
        <p className="text-sm font-medium">Portada principal (Hero)</p>
        <p className="text-xs text-muted-foreground">
          Imagen o GIF único que se muestra a la derecha del texto en el inicio. Sin imagen seleccionada se muestra
          una composición centrada en el texto y los botones (sin placeholder). Recomendado: imagen cuadrada o
          apaisada, 1200×1200 px o 1200×900 px, máx. 4 MB (15 MB si es GIF animado). Formatos: JPG, PNG, WEBP o GIF
          animado (se conservan transparencias y animación).
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setVariante("desktop")}
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
            variante === "desktop" ? "border-primary bg-primary/10 text-primary" : "border-border"
          }`}
        >
          Imagen de escritorio
        </button>
        <button
          type="button"
          onClick={() => setVariante("mobile")}
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
            variante === "mobile" ? "border-primary bg-primary/10 text-primary" : "border-border"
          }`}
        >
          Imagen de móvil (opcional)
        </button>
      </div>
      {variante === "mobile" && (
        <p className="text-xs text-muted-foreground">Si no se configura, se usa la misma imagen de escritorio.</p>
      )}

      {urlActual ? (
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={urlParaMostrar(urlActual)}
            alt={altActual ?? ""}
            className="h-24 w-24 rounded-lg border border-border object-cover"
          />
          <button
            type="button"
            onClick={() => asignar(null, null)}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-destructive hover:border-destructive"
          >
            Quitar selección
          </button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Sin imagen seleccionada para esta variante.</p>
      )}

      <label className="block text-sm font-medium">
        Texto alternativo (alt)
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          maxLength={200}
          placeholder="Describe la foto, ej. Medalla deportiva en PLA azul"
        />
        {urlActual && (
          <button
            type="button"
            onClick={() => asignar(urlActual, alt || null)}
            className="mt-1 text-xs font-semibold text-primary hover:underline"
          >
            Guardar texto alternativo
          </button>
        )}
      </label>

      <div className="flex gap-2 border-b border-border text-xs font-semibold">
        <button
          type="button"
          onClick={() => setPestana("subir")}
          className={`px-2 pb-2 ${pestana === "subir" ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}
        >
          Subir nueva
        </button>
        <button
          type="button"
          onClick={() => setPestana("subidas")}
          className={`px-2 pb-2 ${pestana === "subidas" ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}
        >
          Ya subidas
        </button>
        <button
          type="button"
          onClick={() => setPestana("catalogo-portafolio")}
          className={`px-2 pb-2 ${pestana === "catalogo-portafolio" ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}
        >
          Catálogo y portafolio
        </button>
      </div>

      {pestana === "subir" && (
        <label className="inline-block cursor-pointer rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary">
          {subiendo ? "Subiendo..." : "Elegir archivo desde el dispositivo"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={subir}
            disabled={subiendo}
          />
        </label>
      )}

      {pestana === "subidas" && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {medios.length === 0 && <p className="col-span-full text-xs text-muted-foreground">Aún no hay imágenes subidas.</p>}
          {medios.map((medio) => (
            <button
              key={medio.id}
              type="button"
              onClick={() => asignar(medio.url, medio.alt ?? alt ?? null)}
              className="overflow-hidden rounded-lg border border-border hover:border-primary"
              title={medio.esAnimado ? "GIF animado" : "Imagen"}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlImagenMarca(medio.url)} alt={medio.alt ?? ""} className="h-20 w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {pestana === "catalogo-portafolio" && (
        <div className="space-y-3">
          {cargandoGaleria && <p className="text-xs text-muted-foreground">Cargando...</p>}
          {!cargandoGaleria && (
            <>
              <div>
                <p className="text-xs font-semibold text-muted-foreground">Fotos del catálogo</p>
                <div className="mt-1 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {galeria.catalogo.map((foto, i) => (
                    <button
                      key={`catalogo-${i}`}
                      type="button"
                      onClick={() => asignar(foto.url, foto.alt)}
                      className="overflow-hidden rounded-lg border border-border hover:border-primary"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={foto.url} alt={foto.alt} className="h-20 w-full object-cover" />
                    </button>
                  ))}
                  {galeria.catalogo.length === 0 && (
                    <p className="col-span-full text-xs text-muted-foreground">Sin fotos de catálogo disponibles.</p>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground">Fotos del portafolio</p>
                <div className="mt-1 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {galeria.portafolio.map((foto, i) => (
                    <button
                      key={`portafolio-${i}`}
                      type="button"
                      onClick={() => asignar(foto.url, foto.alt)}
                      className="overflow-hidden rounded-lg border border-border hover:border-primary"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={foto.url} alt={foto.alt} className="h-20 w-full object-cover" />
                    </button>
                  ))}
                  {galeria.portafolio.length === 0 && (
                    <p className="col-span-full text-xs text-muted-foreground">Sin fotos de portafolio disponibles.</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="space-y-3 rounded-lg border border-border p-3">
        <p className="text-xs font-semibold text-muted-foreground">Presentación de la imagen</p>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-medium">
            Ajuste
            <select
              className="mt-1 w-full rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
              value={ajuste}
              onChange={(e) => setAjuste(e.target.value as "contain" | "cover")}
            >
              <option value="contain">Imagen completa (contain)</option>
              <option value="cover">Rellenar espacio (cover)</option>
            </select>
          </label>
          <label className="block text-xs font-medium">
            Zoom ({zoom}%)
            <input
              type="range"
              min={100}
              max={150}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="mt-2 w-full"
            />
          </label>
          <label className="block text-xs font-medium">
            Posición horizontal ({posicionX}%)
            <input
              type="range"
              min={0}
              max={100}
              value={posicionX}
              onChange={(e) => setPosicionX(Number(e.target.value))}
              className="mt-2 w-full"
            />
          </label>
          <label className="block text-xs font-medium">
            Posición vertical ({posicionY}%)
            <input
              type="range"
              min={0}
              max={100}
              value={posicionY}
              onChange={(e) => setPosicionY(Number(e.target.value))}
              className="mt-2 w-full"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={guardarPresentacion}
          disabled={guardandoPresentacion}
          className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary disabled:opacity-60"
        >
          {guardandoPresentacion ? "Guardando..." : "Guardar presentación"}
        </button>
      </div>

      <div>
        <div className="flex gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setVistaPrevia("escritorio")}
            className={vistaPrevia === "escritorio" ? "text-primary" : "text-muted-foreground"}
          >
            Vista previa escritorio
          </button>
          <span className="text-muted-foreground">·</span>
          <button
            type="button"
            onClick={() => setVistaPrevia("movil")}
            className={vistaPrevia === "movil" ? "text-primary" : "text-muted-foreground"}
          >
            Vista previa móvil
          </button>
        </div>
        <div
          className={`mt-2 overflow-hidden rounded-xl border border-border bg-surface-elevated ${
            vistaPrevia === "movil" ? "aspect-square w-36" : "aspect-square w-64"
          }`}
        >
          {urlVistaPrevia ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={urlParaMostrar(urlVistaPrevia)}
              alt={altActual ?? ""}
              className="h-full w-full"
              style={estiloPreview}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
              Sin imagen
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
