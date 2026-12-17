import bcrypt from "bcryptjs";

// Usuarios de staff para la demo del panel admin/moderador.
// SUPUESTO: el backend real (apps/api) ya define RBAC con 9 roles sobre Postgres
// (ver apps/api/app/models/rbac.py), pero el panel web aún no está integrado con
// ese servicio. Mientras tanto se usa esta lista fija en memoria, limitada a los
// roles que la especificación pide para este panel: SUPERADMIN, COMERCIAL (E02/E06)
// y CRM (E03, gestión de clientes/oportunidades). Password demo para todos: "Llita123".
export type StaffUser = {
  email: string;
  nombre: string;
  rol: "SUPERADMIN" | "COMERCIAL" | "CRM";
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
];

export function buscarStaffPorEmail(email: string): StaffUser | undefined {
  return STAFF.find((s) => s.email.toLowerCase() === email.toLowerCase());
}

export function verificarPasswordStaff(staff: StaffUser, password: string): boolean {
  return bcrypt.compareSync(password, staff.passwordHash);
}
