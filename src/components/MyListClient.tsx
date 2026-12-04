"use client";

import { useEffect, useState } from "react";
import type { Series, WatchProgress } from "@/lib/types";
import { clearProgress, getAllProgress, getFavorites } from "@/lib/store";
import SeriesCard from "@/components/SeriesCard";

export default function MyListClient({ series }: { series: Series[] }) {
  const [favIds, setFavIds] = useState<string[]>([]);
  const [progress, setProgress] = useState<Record<string, WatchProgress>>({});
  const [ready, setReady] = useState(false);

  const refresh = () => {
    setFavIds(getFavorites());
    setProgress(getAllProgress());
  };

  useEffect(() => {
    refresh();
    setReady(true);
  }, []);

  const favorites = series.filter((s) => favIds.includes(s.id));
  const watching = series
    .filter((s) => progress[s.id])
    .sort((a, b) => (progress[b.id]?.updatedAt ?? 0) - (progress[a.id]?.updatedAt ?? 0));

  const progressMap = Object.fromEntries(
    Object.values(progress).map((p) => [
      p.seriesId,
      {
        episodeNumber: p.episodeNumber,
        ratio: p.duration > 0 ? Math.min(1, p.position / p.duration) : 0,
      },
    ])
  );

  if (!ready) {
    return (
      <div className="grid grid-cols-3 gap-3 px-4 py-6 sm:grid-cols-4 sm:px-6 md:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton aspect-poster rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-black tracking-tight">My List</h1>

      <h2 className="mt-7 text-lg font-bold">Continue Watching</h2>
      {watching.length === 0 ? (
        <p className="mt-2 text-sm text-white/50">
          Nothing in progress. Start a drama and it will wait for you here.
        </p>
      ) : (
        <>
          <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
            {watching.map((s) => (
              <SeriesCard key={s.id} series={s} progress={progressMap[s.id]} />
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {watching.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  clearProgress(s.id);
                  refresh();
                }}
                className="rounded-full bg-white/8 px-3 py-1 text-xs text-white/60 transition hover:bg-white/15"
              >
                ✕ Remove “{s.title}”
              </button>
            ))}
          </div>
        </>
      )}

      <h2 className="mt-9 text-lg font-bold">Favorites</h2>
      {favorites.length === 0 ? (
        <p className="mt-2 text-sm text-white/50">
          No favorites yet. Tap “My List” on any drama to save it here.
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {favorites.map((s) => (
            <SeriesCard key={s.id} series={s} />
          ))}
        </div>
      )}
    </div>
  );
}
