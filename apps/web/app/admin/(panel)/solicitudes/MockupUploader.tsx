"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, Upload } from "lucide-react";
import { urlImagenMockup } from "@/lib/submissionsCliente";

type Props = {
  submissionId: string;
  referencia: string;
  mockupUrl?: string;
  mockupEstado?: string;
  mockupComentario?: string;
};

const ETIQUETAS_ESTADO: Record<string, { texto: string; clase: string }> = {
  ESPERANDO_APROBACION_MOCKUP: { texto: "Esperando respuesta del cliente", clase: "bg-primary/15 text-primary" },
  MOCKUP_APROBADO: { texto: "Aprobado por el cliente", clase: "bg-success/15 text-success" },
  MOCKUP_RECHAZADO: { texto: "El cliente pidió cambios", clase: "bg-destructive/15 text-destructive" },
};

export default function MockupUploader({ submissionId, referencia, mockupUrl, mockupEstado, mockupComentario }: Props) {
  const router = useRouter();
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function subir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;

    setSubiendo(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.set("imagen", archivo);
      const res = await fetch(`/api/admin/solicitudes/${submissionId}/mockup`, {
        method: "PUT",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo subir el mockup.");
        return;
      }
      router.refresh();
    } catch {
      setError("No se pudo subir el mockup. Revisa tu conexión.");
    } finally {
      setSubiendo(false);
    }
  }

  const estado = mockupEstado ? ETIQUETAS_ESTADO[mockupEstado] : undefined;

  return (
    <div className="mt-3 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-primary">
          <ImageIcon size={14} aria-hidden />
          Mockup / preview del diseño
        </p>
        {estado && <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${estado.clase}`}>{estado.texto}</span>}
      </div>

      {mockupUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={urlImagenMockup(mockupUrl)}
          alt={`Mockup de la solicitud ${referencia}`}
          className="mt-2 max-h-48 rounded-lg border border-border"
        />
      )}

      {mockupEstado === "MOCKUP_RECHAZADO" && mockupComentario && (
        <p className="mt-2 rounded-md bg-destructive/10 p-2 text-xs text-destructive">
          Cambios pedidos: {mockupComentario}
        </p>
      )}

      <label className="mt-2 flex w-fit cursor-pointer items-center gap-1.5 rounded-full border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10">
        <Upload size={14} aria-hidden />
        {subiendo ? "Subiendo..." : mockupUrl ? "Reemplazar mockup" : "Subir mockup"}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={subiendo}
          className="hidden"
          onChange={subir}
        />
      </label>

      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
