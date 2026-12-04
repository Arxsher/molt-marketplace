"use client";

import { useEffect, useState } from "react";
import { isFavorite, toggleFavorite } from "@/lib/store";

export default function FavoriteButton({
  seriesId,
  className = "",
}: {
  seriesId: string;
  className?: string;
}) {
  const [fav, setFav] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setFav(isFavorite(seriesId));
    setReady(true);
  }, [seriesId]);

  return (
    <button
      onClick={() => setFav(toggleFavorite(seriesId))}
      className={`rounded-full px-5 py-2.5 text-sm font-semibold backdrop-blur transition ${
        fav
          ? "bg-accent text-white"
          : "bg-white/12 text-white hover:bg-white/20"
      } ${className}`}
      aria-pressed={fav}
    >
      {ready && fav ? "❤️ In My List" : "🤍 My List"}
    </button>
  );
}
