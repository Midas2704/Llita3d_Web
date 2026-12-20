import { aParrafos } from "@/lib/textoFormateado";

type Props = { texto: string; className?: string };

// Renderiza texto con saltos de línea ingresados por el administrador,
// diferenciando un salto de línea simple (línea nueva dentro del mismo
// párrafo, <br/>) de un párrafo independiente (línea en blanco, nuevo <p>
// con un margen moderado). Antes se usaba whitespace-pre-line directo, que
// dejaba una separación visual igual de grande entre cada línea y cada
// párrafo; acá el espacio entre párrafos es explícito y chico.
export default function TextoFormateado({ texto, className }: Props) {
  const parrafos = aParrafos(texto);

  if (parrafos.length === 0) return null;

  return (
    <div className={className}>
      {parrafos.map((lineas, indice) => (
        <p key={indice} className={indice > 0 ? "mt-2" : undefined}>
          {lineas.map((linea, i) => (
            <span key={i}>
              {linea}
              {i < lineas.length - 1 && <br />}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
