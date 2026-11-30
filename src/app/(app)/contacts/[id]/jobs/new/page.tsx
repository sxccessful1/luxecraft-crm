import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { easternToday } from "@/lib/dates";
import type { Vehicle } from "@/lib/vehicles";
import { ActionForm } from "@/components/ActionForm";
import { JobFields } from "@/components/JobFields";
import { NotesField } from "@/components/NotesField";
import { PageHeader } from "@/components/PageHeader";
import { createJob, logCompletedJob } from "../../../../jobs/actions";

/**
 * Default: log a job you've finished (saved as Completed with its price, counts toward revenue).
 * ?as=lead: put a not-yet-done job on the pipeline as a New Lead instead.
 */
export default async function NewJobPage({ params, searchParams }: PageProps<"/contacts/[id]/jobs/new">) {
  const { id } = await params;
  const asLead = (await searchParams).as === "lead";
  const { supabase } = await requireUser();
  const [{ data: contact }, { data: vehicles }] = await Promise.all([
    supabase.from("contacts").select("name").eq("id", id).maybeSingle(),
    supabase.from("vehicles").select("*").eq("contact_id", id).order("created_at"),
  ]);
  if (!contact) notFound();
  const vehicleList = (vehicles ?? []) as Vehicle[];

  if (asLead) {
    return (
      <>
        <PageHeader title={`New lead · ${contact.name}`} backHref={`/contacts/${id}/jobs/new`} />
        <div className="px-4 pt-4">
          <p className="mb-4 text-sm text-gray-500">This goes on the pipeline as a “New Lead”.</p>
          <ActionForm action={createJob.bind(null, id)} submitLabel="Add to pipeline" cancelHref={`/contacts/${id}`}>
            <JobFields vehicles={vehicleList} showPrice={false} />
            <NotesField label="Job notes" />
          </ActionForm>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title={`Log a job · ${contact.name}`} backHref={`/contacts/${id}`} />
      <div className="space-y-4 px-4 pt-4">
        <p className="text-sm text-gray-500">Saved as Completed. The price counts toward revenue.</p>
        <ActionForm action={logCompletedJob.bind(null, id)} submitLabel="Save job" cancelHref={`/contacts/${id}`}>
          <JobFields vehicles={vehicleList} completedOn={easternToday()} />
          <NotesField label="Job notes" />
        </ActionForm>
        <p className="pb-4 text-center text-sm text-gray-500">
          Not done yet?{" "}
          <Link href={`/contacts/${id}/jobs/new?as=lead`} className="font-medium text-accent underline">
            Add it to the pipeline as a lead
          </Link>
        </p>
      </div>
    </>
  );
}
