import { getAllSeries } from "@/lib/catalog";
import AdminClient from "@/components/AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const series = await getAllSeries();
  return <AdminClient series={series} />;
}
