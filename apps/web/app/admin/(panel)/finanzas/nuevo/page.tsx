import Link from "next/link";
import GastoForm from "@/components/admin/GastoForm";

export const metadata = { title: "Nuevo gasto — Llita.3D" };

export default function NuevoGastoPage() {
  return (
    <div>
      <Link href="/admin/finanzas" className="text-sm text-sky-600 hover:underline">
        ← Finanzas
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Nuevo gasto</h1>
      <GastoForm />
    </div>
  );
}
