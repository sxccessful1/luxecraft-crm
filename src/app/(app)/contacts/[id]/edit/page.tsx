import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import type { Contact } from "@/lib/contacts";
import { ContactForm } from "@/components/ContactForm";
import { PageHeader } from "@/components/PageHeader";
import { updateContact } from "../../actions";

export default async function EditContactPage({ params }: PageProps<"/contacts/[id]/edit">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("contacts").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const contact = data as Contact;

  return (
    <>
      <PageHeader title="Edit contact" backHref={`/contacts/${id}`} />
      <div className="px-4 pt-4">
        <ContactForm action={updateContact.bind(null, id)} contact={contact} submitLabel="Save changes" cancelHref={`/contacts/${id}`} />
      </div>
    </>
  );
}
