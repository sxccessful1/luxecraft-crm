import { requireUser } from "@/lib/supabase/server";
import { BottomNav } from "@/components/BottomNav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireUser();
  return (
    <div className="mx-auto min-h-screen max-w-2xl pb-28">
      {children}
      <BottomNav />
    </div>
  );
}
