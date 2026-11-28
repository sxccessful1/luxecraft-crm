import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { COMPLETED_DAYS_SHOWN, loadJobs } from "@/lib/jobQueries";
import { PageHeader } from "@/components/PageHeader";
import { PipelineBoard } from "@/components/PipelineBoard";

export default async function PipelinePage() {
  const { supabase } = await requireUser();
  const [{ jobs, error }, { count: lostCount }] = await Promise.all([
    loadJobs(supabase, "open"),
    supabase.from("jobs").select("id", { count: "exact", head: true }).eq("stage", "lost"),
  ]);

  return (
    <>
      <PageHeader
        title="Pipeline"
        right={
          <Link href="/pipeline/lost" className="min-h-12 px-2 py-3 text-sm font-medium text-gray-500">
            Lost ({lostCount ?? 0})
          </Link>
        }
      />
      <div className="px-4 pb-3 pt-4">
        <Link href="/pipeline/new" className="btn-primary w-full">+ New lead</Link>
        <p className="mt-3 text-sm text-gray-500">
          Swipe sideways to see every stage. Press and hold a card to drag it, or use “Move to…”.
        </p>
      </div>
      {error ? (
        <p className="mx-4 rounded-xl bg-red-50 px-4 py-3 text-red-700">Couldn&apos;t load the pipeline. Pull down to refresh.</p>
      ) : (
        <PipelineBoard initialJobs={jobs} />
      )}
      <p className="px-4 text-xs text-gray-400">Completed shows the last {COMPLETED_DAYS_SHOWN} days. Older jobs are on each customer&apos;s profile.</p>
    </>
  );
}
