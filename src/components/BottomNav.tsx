"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/pipeline", label: "Pipeline", match: ["/pipeline", "/jobs"] },
  { href: "/contacts", label: "Contacts", match: ["/contacts"] },
  { href: "/analytics", label: "Analytics", match: ["/analytics"] },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-2xl">
        {TABS.map((t) => {
          const active = t.match.some((m) => pathname.startsWith(m));
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                className={`flex min-h-16 items-center justify-center text-base font-semibold ${active ? "text-accent" : "text-gray-500"}`}
                aria-current={active ? "page" : undefined}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
