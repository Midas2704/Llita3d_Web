import Link from "next/link";
import OportunidadForm from "@/components/admin/OportunidadForm";

export const metadata = { title: "Nueva oportunidad — CRM — Llita.3D" };

export default function NuevaOportunidadPage() {
  return (
    <div>
      <Link href="/admin/oportunidades" className="text-sm text-primary hover:underline">
        ← Oportunidades
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Nueva oportunidad</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Para un lead ingresado manualmente (llamada, WhatsApp, feria, etc).
      </p>
      <OportunidadForm />
    </div>
  );
}
