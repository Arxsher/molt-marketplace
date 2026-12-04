import { getAllSeries } from "@/lib/catalog";
import Hero from "@/components/Hero";
import Rail from "@/components/Rail";
import ContinueRail from "@/components/ContinueRail";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const series = await getAllSeries();

  const spotlight = [...series].sort((a, b) => b.views - a.views).slice(0, 3);
  const trending = [...series].sort((a, b) => b.views - a.views);
  const newest = [...series].sort(
    (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)
  );

  return (
    <div className="pb-4">
      <Hero series={spotlight} />
      {series.length === 0 ? (
        <div className="px-4 py-16 text-center sm:px-6">
          <p className="text-4xl">🎬</p>
          <h2 className="mt-3 text-xl font-bold">No dramas yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-white/55">
            This is your platform. Head to the Admin page to add your first
            series and episodes.
          </p>
          <a
            href="/admin"
            className="mt-5 inline-block rounded-full bg-accent px-6 py-2.5 text-sm font-bold"
          >
            ➕ Add your first drama
          </a>
        </div>
      ) : (
        <>
          <ContinueRail series={series} />
          <Rail title="🔥 Trending Now" series={trending} />
          <Rail title="✨ New Releases" series={newest} />
          <Rail title="📚 All Dramas" series={series} />
        </>
      )}
    </div>
  );
}
