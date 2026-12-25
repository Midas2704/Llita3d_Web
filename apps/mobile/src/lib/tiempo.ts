export function tiempoRelativo(iso: string): string {
  const ahora = Date.now();
  const entonces = new Date(iso).getTime();
  const diffMs = Math.max(0, ahora - entonces);
  const minutos = Math.floor(diffMs / 60000);
  if (minutos < 1) return "ahora";
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas}h`;
  const dias = Math.floor(horas / 24);
  if (dias < 30) return `hace ${dias}d`;
  const meses = Math.floor(dias / 30);
  return `hace ${meses} mes${meses > 1 ? "es" : ""}`;
}

export function formatoCLP(valor: number | null): string {
  if (valor === null || valor === undefined) return "Sin definir";
  return `$${Math.round(valor).toLocaleString("es-CL")}`;
}

export function formatoFecha(iso: string): string {
  return new Date(iso).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" });
}

export function esHoy(iso: string): boolean {
  const fecha = new Date(iso);
  const ahora = new Date();
  return (
    fecha.getFullYear() === ahora.getFullYear() &&
    fecha.getMonth() === ahora.getMonth() &&
    fecha.getDate() === ahora.getDate()
  );
}
