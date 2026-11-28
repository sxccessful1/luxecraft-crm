import { ContactForm } from "@/components/ContactForm";
import { PageHeader } from "@/components/PageHeader";
import { createContact } from "../actions";

export default function NewContactPage() {
  return (
    <>
      <PageHeader title="New contact" backHref="/contacts" />
      <div className="px-4 pt-4">
        <ContactForm action={createContact} submitLabel="Save contact" cancelHref="/contacts" />
      </div>
    </>
  );
}
