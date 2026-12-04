"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Series } from "@/lib/types";

export default function Hero({ series }: { series: Series[] }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (series.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % series.length), 6000);
    return () => clearInterval(t);
  }, [series.length]);

  if (series.length === 0) return null;
  const s = series[idx % series.length];

  return (
    <section className="relative overflow-hidden">
      <div className="relative h-[62vh] max-h-[520px] min-h-[380px] w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={s.id}
          src={s.poster}
          alt=""
          className="absolute inset-0 h-full w-full animate-fade-up object-cover object-top opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/70 via-transparent to-transparent" />

        <div className="absolute inset-x-0 bottom-0 p-4 pb-6 sm:p-6">
          <span className="rounded-md bg-accent px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider">
            #{idx + 1} Spotlight
          </span>
          <h1 className="mt-3 max-w-xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
            {s.title}
          </h1>
          <p className="mt-2 line-clamp-2 max-w-lg text-sm text-white/70">
            {s.synopsis}
          </p>
          <div className="mt-1.5 text-xs text-white/45">
            {s.year} · {s.episodes.length} episodes · {s.tags.join(" · ")}
          </div>
          <div className="mt-4 flex gap-3">
            <Link
              href={`/watch/${s.id}/1`}
              className="rounded-full bg-accent px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-accent/30 transition hover:bg-accent/90"
            >
              ▶ Watch now
            </Link>
            <Link
              href={`/series/${s.id}`}
              className="rounded-full bg-white/12 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              Details
            </Link>
          </div>
          {series.length > 1 && (
            <div className="mt-5 flex gap-1.5">
              {series.map((d, i) => (
                <button
                  key={d.id}
                  aria-label={`Spotlight ${i + 1}`}
                  onClick={() => setIdx(i)}
                  className={`h-1 rounded-full transition-all ${
                    i === idx ? "w-7 bg-accent" : "w-3 bg-white/30"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
