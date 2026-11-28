import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { JobFields } from "@/components/JobFields";
import { LeadSourcePicker } from "@/components/LeadSourcePicker";
import { NotesField } from "@/components/NotesField";
import { PageHeader } from "@/components/PageHeader";
import { createLead } from "../../jobs/actions";

export default function NewLeadPage() {
  return (
    <>
      <PageHeader title="New lead" backHref="/pipeline" />
      <div className="space-y-4 px-4 pt-4">
        <p className="text-sm text-gray-500">
          Already a customer? Open them in <Link href="/contacts" className="font-medium text-accent underline">Contacts</Link> and tap “+ New job”.
        </p>
        <ActionForm action={createLead} submitLabel="Save lead" cancelHref="/pipeline">
          <div>
            <label htmlFor="name" className="label">Name *</label>
            <input id="name" name="name" required autoComplete="name" className="field" />
          </div>
          <div>
            <label htmlFor="phone" className="label">Phone</label>
            <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" className="field" />
          </div>
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" name="email" type="email" inputMode="email" autoComplete="email" className="field" />
          </div>
          <div>
            <label htmlFor="address" className="label">Address</label>
            <input id="address" name="address" autoComplete="street-address" className="field" />
          </div>
          <LeadSourcePicker />
          <JobFields showPrice={false} />
          <NotesField />
        </ActionForm>
      </div>
    </>
  );
}
