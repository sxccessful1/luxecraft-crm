import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { loadJob } from "@/lib/jobQueries";
import type { Vehicle } from "@/lib/vehicles";
import { ActionForm } from "@/components/ActionForm";
import { JobFields } from "@/components/JobFields";
import { NotesField } from "@/components/NotesField";
import { PageHeader } from "@/components/PageHeader";
import { updateJob } from "../../actions";

export default async function EditJobPage({ params }: PageProps<"/jobs/[id]/edit">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const job = await loadJob(supabase, id);
  if (!job) notFound();
  const { data: vehicles } = await supabase.from("vehicles").select("*").eq("contact_id", job.contact_id).order("created_at");

  return (
    <>
      <PageHeader title="Edit job" backHref={`/jobs/${id}`} />
      <div className="px-4 pt-4">
        <ActionForm action={updateJob.bind(null, id, job.contact_id)} submitLabel="Save changes" cancelHref={`/jobs/${id}`}>
          <JobFields job={job} vehicles={(vehicles ?? []) as Vehicle[]} selectedVehicleIds={job.vehicles.map((v) => v.id)} />
          <NotesField label="Job notes" defaultValue={job.notes} />
        </ActionForm>
      </div>
    </>
  );
}
