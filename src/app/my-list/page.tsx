import { getAllSeries } from "@/lib/catalog";
import MyListClient from "@/components/MyListClient";

export const dynamic = "force-dynamic";

export default async function MyListPage() {
  const series = await getAllSeries();
  return <MyListClient series={series} />;
}
