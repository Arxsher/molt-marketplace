import Link from "next/link";
import type { Series } from "@/lib/types";

export default function SeriesCard({
  series,
  progress,
}: {
  series: Series;
  progress?: { episodeNumber: number; ratio: number };
}) {
  const href = progress
    ? `/watch/${series.id}/${progress.episodeNumber}`
    : `/series/${series.id}`;
  return (
    <Link href={href} className="group w-[118px] shrink-0 sm:w-[140px]">
      <div className="relative overflow-hidden rounded-xl bg-panel2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={series.poster}
          alt={series.title}
          loading="lazy"
          className="aspect-poster w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute right-1.5 top-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-white/90">
          {series.episodes.length} EP
        </span>
        {progress && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
            <div
              className="h-full bg-accent"
              style={{ width: `${Math.round(progress.ratio * 100)}%` }}
            />
          </div>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-[13px] font-medium leading-snug text-white/90">
        {series.title}
      </p>
      {progress ? (
        <p className="mt-0.5 text-[11px] text-accent2">
          Continue · EP {progress.episodeNumber}
        </p>
      ) : (
        <p className="mt-0.5 line-clamp-1 text-[11px] text-white/40">
          {series.tags.slice(0, 2).join(" · ")}
        </p>
      )}
    </Link>
  );
}
