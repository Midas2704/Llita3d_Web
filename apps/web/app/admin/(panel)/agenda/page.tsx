import { listarAgendaRetiros } from "@/lib/retiros";
import AgendaRetiros from "@/components/admin/AgendaRetiros";

export const dynamic = "force-dynamic";
export const metadata = { title: "Agenda de retiros — Llita.3D" };

export default async function AgendaAdminPage() {
  const retiros = await listarAgendaRetiros();

  return (
    <div>
      <h1 className="text-2xl font-bold">Agenda de retiros</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Retiros en persona agendados por clientes. {retiros.length} retiro(s) en total.
      </p>

      <div className="mt-6">
        <AgendaRetiros retiros={retiros} />
      </div>
    </div>
  );
}
