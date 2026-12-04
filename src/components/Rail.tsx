import type { Series } from "@/lib/types";
import SeriesCard from "./SeriesCard";

export default function Rail({
  title,
  series,
  progressMap,
}: {
  title: string;
  series: Series[];
  progressMap?: Record<string, { episodeNumber: number; ratio: number }>;
}) {
  if (series.length === 0) return null;
  return (
    <section className="mt-8 animate-fade-up">
      <h2 className="px-4 text-lg font-bold tracking-tight sm:px-6">{title}</h2>
      <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto px-4 pb-1 sm:px-6">
        {series.map((s) => (
          <SeriesCard key={s.id} series={s} progress={progressMap?.[s.id]} />
        ))}
      </div>
    </section>
  );
}
