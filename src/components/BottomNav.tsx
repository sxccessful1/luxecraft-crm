"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// More tabs (Pipeline, Analytics) get added here in later steps.
const TABS = [{ href: "/contacts", label: "Contacts" }] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-2xl">
        {TABS.map((t) => {
          const active = pathname.startsWith(t.href);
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
