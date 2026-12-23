// Tipos del drop semanal de edición limitada (pedido de Jefa, 23 dic 2026),
// separados de lib/drops.ts (que usa fs/node) para poder importarlos también
// desde componentes cliente. Implementado completo pero desactivado por
// defecto: solo se muestra en la web pública si Jefa activa un drop desde
// /admin/drops.
export type Drop = {
  id: string;
  titulo: string;
  descripcion: string;
  fotoUrl: string | null;
  precio: number;
  unidadesDisponibles: number;
  unidadesVendidas: number;
  fechaLanzamiento: string;
  activo: boolean;
  productoTiendaId: string | null;
  creadoEn: string;
  actualizadoEn: string;
};
