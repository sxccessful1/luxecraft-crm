export function NotesField({ name = "notes", label = "Notes", defaultValue }: { name?: string; label?: string; defaultValue?: string | null }) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <textarea id={name} name={name} rows={3} defaultValue={defaultValue ?? ""} className="field" />
    </div>
  );
}
