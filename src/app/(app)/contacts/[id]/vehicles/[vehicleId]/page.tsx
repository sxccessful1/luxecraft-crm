import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { vehicleLabel, type Vehicle } from "@/lib/vehicles";
import { PageHeader } from "@/components/PageHeader";
import { VehicleForm } from "@/components/VehicleForm";
import { DeleteButton } from "@/components/DeleteButton";
import { deleteVehicle, updateVehicle } from "../actions";

export default async function EditVehiclePage({ params }: PageProps<"/contacts/[id]/vehicles/[vehicleId]">) {
  const { id, vehicleId } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("vehicles").select("*").eq("id", vehicleId).eq("contact_id", id).maybeSingle();
  if (!data) notFound();
  const vehicle = data as Vehicle;

  return (
    <>
      <PageHeader title="Edit vehicle" backHref={`/contacts/${id}`} />
      <div className="space-y-6 px-4 pt-4">
        <VehicleForm
          action={updateVehicle.bind(null, id, vehicleId)}
          vehicle={vehicle}
          submitLabel="Save changes"
          cancelHref={`/contacts/${id}`}
        />
        <DeleteButton
          onDelete={deleteVehicle.bind(null, id, vehicleId)}
          label="Delete vehicle"
          confirmText={`Delete ${vehicleLabel(vehicle)}? This can't be undone.`}
        />
      </div>
    </>
  );
}
