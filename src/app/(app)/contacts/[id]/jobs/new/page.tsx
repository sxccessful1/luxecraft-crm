import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import type { Vehicle } from "@/lib/vehicles";
import { ActionForm } from "@/components/ActionForm";
import { JobFields } from "@/components/JobFields";
import { NotesField } from "@/components/NotesField";
import { PageHeader } from "@/components/PageHeader";
import { createJob } from "../../../../jobs/actions";

export default async function NewJobPage({ params }: PageProps<"/contacts/[id]/jobs/new">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const [{ data: contact }, { data: vehicles }] = await Promise.all([
    supabase.from("contacts").select("name").eq("id", id).maybeSingle(),
    supabase.from("vehicles").select("*").eq("contact_id", id).order("created_at"),
  ]);
  if (!contact) notFound();

  return (
    <>
      <PageHeader title={`New job · ${contact.name}`} backHref={`/contacts/${id}`} />
      <div className="px-4 pt-4">
        <p className="mb-4 text-sm text-gray-500">The job starts in “New Lead” on the pipeline.</p>
        <ActionForm action={createJob.bind(null, id)} submitLabel="Save job" cancelHref={`/contacts/${id}`}>
          <JobFields vehicles={(vehicles ?? []) as Vehicle[]} showPrice={false} />
          <NotesField label="Job notes" />
        </ActionForm>
      </div>
    </>
  );
}
