import Link from "next/link";
import CampanaForm from "@/components/admin/CampanaForm";

export const metadata = { title: "Nueva campaña — Llita.3D" };

export default function NuevaCampanaPage() {
  return (
    <div>
      <Link href="/admin/marketing" className="text-sm text-primary hover:underline">
        ← Marketing
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Nueva campaña</h1>
      <CampanaForm />
    </div>
  );
}
