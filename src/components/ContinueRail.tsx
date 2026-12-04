"use client";

import { useEffect, useState } from "react";
import type { Series } from "@/lib/types";
import { getAllProgress } from "@/lib/store";
import Rail from "./Rail";

export default function ContinueRail({ series }: { series: Series[] }) {
  const [progressMap, setProgressMap] = useState<Record<
    string,
    { episodeNumber: number; ratio: number }
  > | null>(null);

  useEffect(() => {
    const all = getAllProgress();
    const map: Record<string, { episodeNumber: number; ratio: number }> = {};
    for (const p of Object.values(all)) {
      map[p.seriesId] = {
        episodeNumber: p.episodeNumber,
        ratio: p.duration > 0 ? Math.min(1, p.position / p.duration) : 0,
      };
    }
    setProgressMap(map);
  }, []);

  if (!progressMap) return null;
  const items = series
    .filter((s) => progressMap[s.id])
    .sort(
      (a, b) =>
        (getAllProgress()[b.id]?.updatedAt ?? 0) -
        (getAllProgress()[a.id]?.updatedAt ?? 0)
    );
  if (items.length === 0) return null;

  return <Rail title="Continue Watching" series={items} progressMap={progressMap} />;
}
