import { Skeleton } from "@/components/ui/Skeleton";

/** Esqueleto del dashboard admin (tono neutro): título y lista de fees. */
export default function AdminDashboardLoading() {
  return (
    <div className="tone-admin mx-auto max-w-5xl p-4 sm:p-6">
      <Skeleton shape="block" className="mb-4 h-8 w-40" />
      <Skeleton shape="card" rows={6} />
    </div>
  );
}
