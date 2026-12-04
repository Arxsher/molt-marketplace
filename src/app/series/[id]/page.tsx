import Link from "next/link";
import { notFound } from "next/navigation";
import { getSeries } from "@/lib/catalog";
import FavoriteButton from "@/components/FavoriteButton";

export const dynamic = "force-dynamic";

export default async function SeriesPage({
  params,
}: {
  params: { id: string };
}) {
  const series = await getSeries(params.id);
  if (!series) notFound();

  return (
    <div className="animate-fade-up">
      {/* header */}
      <div className="relative">
        <div className="relative h-56 overflow-hidden sm:h-72">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={series.poster}
            alt=""
            className="h-full w-full scale-110 object-cover object-top opacity-45 blur-[1px]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        </div>
        <div className="relative mx-auto -mt-24 flex max-w-4xl gap-4 px-4 sm:-mt-28 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={series.poster}
            alt={series.title}
            className="aspect-poster w-28 shrink-0 rounded-xl object-cover shadow-2xl sm:w-36"
          />
          <div className="min-w-0 pt-24 sm:pt-28">
            <h1 className="text-2xl font-black leading-tight tracking-tight sm:text-3xl">
              {series.title}
            </h1>
            <p className="mt-1 text-xs text-white/50">
              {series.year} · {series.episodes.length} episodes ·{" "}
              {(series.views / 1000).toFixed(1)}k views
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {series.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/75"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <p className="mt-4 text-sm leading-relaxed text-white/70">
          {series.synopsis || "No synopsis yet."}
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          {series.episodes.length > 0 && (
            <Link
              href={`/watch/${series.id}/1`}
              className="rounded-full bg-accent px-7 py-2.5 text-sm font-bold shadow-lg shadow-accent/30 transition hover:bg-accent/90"
            >
              ▶ Play EP 1
            </Link>
          )}
          <FavoriteButton seriesId={series.id} />
        </div>

        <h2 className="mt-8 text-lg font-bold">
          Episodes · {series.episodes.length}
        </h2>
        {series.episodes.length === 0 ? (
          <p className="mt-3 rounded-xl bg-panel p-4 text-sm text-white/55">
            No episodes yet.{" "}
            <Link href="/admin" className="text-accent2 underline">
              Add episodes in Admin →
            </Link>
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-4 gap-2 pb-6 sm:grid-cols-6 md:grid-cols-8">
            {series.episodes.map((e) => (
              <Link
                key={e.id}
                href={`/watch/${series.id}/${e.number}`}
                className="rounded-lg bg-panel2 py-3 text-center text-sm font-semibold text-white/85 transition hover:bg-accent hover:text-white"
              >
                {e.number}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
