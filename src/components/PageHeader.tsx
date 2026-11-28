import Link from "next/link";

export function PageHeader({ title, backHref, right }: { title: string; backHref?: string; right?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-10 flex min-h-16 items-center gap-2 border-b border-gray-100 bg-white px-4">
      {backHref && (
        <Link href={backHref} className="-ml-2 flex min-h-12 min-w-12 items-center justify-center text-2xl text-accent" aria-label="Back">
          ‹
        </Link>
      )}
      <h1 className="flex-1 truncate text-xl font-bold text-gray-900">{title}</h1>
      {right}
    </header>
  );
}
