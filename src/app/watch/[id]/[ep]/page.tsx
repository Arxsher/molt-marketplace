import { notFound, redirect } from "next/navigation";
import { getSeries } from "@/lib/catalog";
import Player from "@/components/Player";

export const dynamic = "force-dynamic";

export default async function WatchPage({
  params,
}: {
  params: { id: string; ep: string };
}) {
  const series = await getSeries(params.id);
  if (!series) notFound();
  if (series.episodes.length === 0) redirect(`/series/${series.id}`);

  const epNum = Number(params.ep);
  const valid = series.episodes.some((e) => e.number === epNum);
  if (!valid) redirect(`/watch/${series.id}/${series.episodes[0].number}`);

  return <Player series={series} episodeNumber={epNum} />;
}
