"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseVehicleForm } from "@/lib/vehicles";
import { requireUser } from "@/lib/supabase/server";

export type FormState = { error: string | null };

export async function createVehicle(contactId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const parsed = parseVehicleForm(form);
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await supabase.from("vehicles").insert({ ...parsed.data, contact_id: contactId });
  if (error) return { error: "Couldn't save. Check your connection and try again." };

  revalidatePath(`/contacts/${contactId}`);
  redirect(`/contacts/${contactId}`);
}

export async function updateVehicle(
  contactId: string,
  vehicleId: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const { supabase } = await requireUser();
  const parsed = parseVehicleForm(form);
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await supabase
    .from("vehicles")
    .update(parsed.data)
    .eq("id", vehicleId)
    .eq("contact_id", contactId);
  if (error) return { error: "Couldn't save. Check your connection and try again." };

  revalidatePath(`/contacts/${contactId}`);
  redirect(`/contacts/${contactId}`);
}

export async function deleteVehicle(contactId: string, vehicleId: string) {
  const { supabase } = await requireUser();
  await supabase.from("vehicles").delete().eq("id", vehicleId).eq("contact_id", contactId);
  revalidatePath(`/contacts/${contactId}`);
  redirect(`/contacts/${contactId}`);
}
