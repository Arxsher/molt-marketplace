import { getAllSeries, searchSeries } from "@/lib/catalog";
import SeriesCard from "@/components/SeriesCard";
import SearchBox from "@/components/SearchBox";

export const dynamic = "force-dynamic";

const POPULAR_TAGS = ["Romance", "Revenge", "Billionaire", "Mafia", "Comedy", "Secret Baby"];

export default async function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const all = await getAllSeries();
  const q = (searchParams.q || "").trim();
  const results = searchSeries(all, q);

  return (
    <div className="px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-black tracking-tight">Search</h1>
      <SearchBox initial={q} />

      {!q && (
        <div className="mt-5 flex flex-wrap gap-2">
          {POPULAR_TAGS.map((t) => (
            <a
              key={t}
              href={`/search?q=${encodeURIComponent(t)}`}
              className="rounded-full bg-white/8 px-3.5 py-1.5 text-xs font-medium text-white/70 transition hover:bg-white/15"
            >
              {t}
            </a>
          ))}
        </div>
      )}

      <p className="mt-6 text-sm text-white/50">
        {q ? (
          <>
            {results.length} result{results.length === 1 ? "" : "s"} for “
            <span className="text-white/85">{q}</span>”
          </>
        ) : (
          "Browse the full catalog"
        )}
      </p>

      {results.length === 0 ? (
        <div className="py-14 text-center">
          <p className="text-4xl">🔍</p>
          <p className="mt-3 text-sm text-white/55">
            No dramas match that search yet.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {results.map((s) => (
            <SeriesCard key={s.id} series={s} />
          ))}
        </div>
      )}
    </div>
  );
}
