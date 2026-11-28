import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { VehicleForm } from "@/components/VehicleForm";
import { createVehicle } from "../actions";

export default async function NewVehiclePage({ params }: PageProps<"/contacts/[id]/vehicles/new">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: contact } = await supabase.from("contacts").select("name").eq("id", id).maybeSingle();
  if (!contact) notFound();

  return (
    <>
      <PageHeader title={`Add vehicle · ${contact.name}`} backHref={`/contacts/${id}`} />
      <div className="px-4 pt-4">
        <VehicleForm action={createVehicle.bind(null, id)} submitLabel="Save vehicle" cancelHref={`/contacts/${id}`} />
      </div>
    </>
  );
}
