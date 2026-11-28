"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseContactForm } from "@/lib/contacts";
import { requireUser } from "@/lib/supabase/server";

export type FormState = { error: string | null };

export async function createContact(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const parsed = parseContactForm(form);
  if (!parsed.ok) return { error: parsed.error };

  const { data, error } = await supabase.from("contacts").insert(parsed.data).select("id").single();
  if (error || !data) return { error: "Couldn't save. Check your connection and try again." };

  revalidatePath("/contacts");
  redirect(`/contacts/${data.id}`);
}

export async function updateContact(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const parsed = parseContactForm(form);
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await supabase.from("contacts").update(parsed.data).eq("id", id);
  if (error) return { error: "Couldn't save. Check your connection and try again." };

  revalidatePath("/contacts");
  revalidatePath(`/contacts/${id}`);
  redirect(`/contacts/${id}`);
}

export async function deleteContact(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("contacts").delete().eq("id", id);
  revalidatePath("/contacts");
  redirect("/contacts");
}
