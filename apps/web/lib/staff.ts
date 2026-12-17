import bcrypt from "bcryptjs";

// Usuarios de staff para la demo del panel admin/moderador.
// SUPUESTO: el backend real (apps/api) ya define RBAC con 9 roles sobre Postgres
// (ver apps/api/app/models/rbac.py), pero el panel web aún no está integrado con
// ese servicio. Mientras tanto se usa esta lista fija en memoria, limitada a los
// roles que la especificación pide para este panel: SUPERADMIN, COMERCIAL (E02/E06),
// CRM (E03, gestión de clientes/oportunidades), PRODUCCION/INVENTARIO (E04, taller
// e inventario de filamentos), FINANZAS/LOGISTICA (E07, finanzas y logística) y
// MARKETING (E08, campañas y reportes de BI).
// Password demo para todos: "Llita123".
export type StaffUser = {
  email: string;
  nombre: string;
  rol: "SUPERADMIN" | "COMERCIAL" | "CRM" | "PRODUCCION" | "INVENTARIO" | "FINANZAS" | "LOGISTICA" | "MARKETING";
  passwordHash: string;
};

const STAFF: StaffUser[] = [
  {
    email: "admin@llita3d.cl",
    nombre: "Admin Llita.3D",
    rol: "SUPERADMIN",
    passwordHash: bcrypt.hashSync("Llita123", 10),
  },
  {
    email: "comercial@llita3d.cl",
    nombre: "Equipo Comercial",
    rol: "COMERCIAL",
    passwordHash: bcrypt.hashSync("Llita123", 10),
  },
  {
    email: "crm@llita3d.cl",
    nombre: "Equipo CRM",
    rol: "CRM",
    passwordHash: bcrypt.hashSync("Llita123", 10),
  },
  {
    email: "produccion@llita3d.cl",
    nombre: "Equipo Producción",
    rol: "PRODUCCION",
    passwordHash: bcrypt.hashSync("Llita123", 10),
  },
  {
    email: "inventario@llita3d.cl",
    nombre: "Equipo Inventario",
    rol: "INVENTARIO",
    passwordHash: bcrypt.hashSync("Llita123", 10),
  },
  {
    email: "finanzas@llita3d.cl",
    nombre: "Equipo Finanzas",
    rol: "FINANZAS",
    passwordHash: bcrypt.hashSync("Llita123", 10),
  },
  {
    email: "logistica@llita3d.cl",
    nombre: "Equipo Logística",
    rol: "LOGISTICA",
    passwordHash: bcrypt.hashSync("Llita123", 10),
  },
  {
    email: "marketing@llita3d.cl",
    nombre: "Equipo Marketing",
    rol: "MARKETING",
    passwordHash: bcrypt.hashSync("Llita123", 10),
  },
];

export function buscarStaffPorEmail(email: string): StaffUser | undefined {
  return STAFF.find((s) => s.email.toLowerCase() === email.toLowerCase());
}

export function verificarPasswordStaff(staff: StaffUser, password: string): boolean {
  return bcrypt.compareSync(password, staff.passwordHash);
}
