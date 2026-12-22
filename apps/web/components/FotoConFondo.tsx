// Caja de foto con fondo coherente: en vez de dejar franjas de un color
// plano a los lados de una foto vertical dentro de una caja horizontal
// (object-contain sin recortar ni deformar el producto), se pone detrás una
// copia de la misma foto ampliada, recortada (object-cover) y desenfocada,
// que actúa de fondo. El producto se ve completo y sin deformar; el espacio
// sobrante ya no se ve como una franja de color sólido, sino como una
// continuación difuminada de la propia foto.
export default function FotoConFondo({
  src,
  alt,
  className = "",
  imgClassName = "",
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-surface-elevated ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full scale-125 object-cover opacity-50 blur-2xl"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`relative h-full w-full object-contain ${imgClassName}`}
      />
    </div>
  );
}
