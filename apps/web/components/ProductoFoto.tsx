import PlaceholderImage from "./PlaceholderImage";

// Las fotos subidas desde el panel admin (ver ProductoForm) se guardan como
// data URL embebida en `imagenes`. Los productos de ejemplo (data/productos.ts)
// solo traen ids de placeholder (ej. "medalla-1"), sin foto real: en ese caso
// se sigue mostrando el degradado de PlaceholderImage.
export function esFotoReal(valor: string) {
  return valor.startsWith("data:") || valor.startsWith("http://") || valor.startsWith("https://") || valor.startsWith("/");
}

export default function ProductoFoto({
  imagenes,
  seed,
  label,
  className = "",
}: {
  imagenes: string[];
  seed: string;
  label?: string;
  className?: string;
}) {
  const foto = imagenes.find(esFotoReal);
  if (foto) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={foto}
        alt={label ?? ""}
        loading="lazy"
        decoding="async"
        className={`bg-surface-elevated object-contain ${className}`}
      />
    );
  }
  return <PlaceholderImage seed={seed} label={label} className={className} />;
}
