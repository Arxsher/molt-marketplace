"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import type { Series } from "@/lib/types";

const inputCls =
  "w-full rounded-lg border border-white/10 bg-panel px-3.5 py-2.5 text-sm outline-none placeholder:text-white/30 focus:border-accent/60";

export default function AdminClient({ series }: { series: Series[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [poster, setPoster] = useState("");
  const [tags, setTags] = useState("");

  const [epSeries, setEpSeries] = useState(series[0]?.id ?? "");
  const [epTitle, setEpTitle] = useState("");
  const [epUrl, setEpUrl] = useState("");

  async function createSeries(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/series", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          synopsis,
          poster,
          tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create series");
      setMsg(`✅ Series “${data.series.title}” created. Now add its episodes below.`);
      setEpSeries(data.series.id);
      setTitle("");
      setSynopsis("");
      setPoster("");
      setTags("");
      router.refresh();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function addEpisode(e: FormEvent) {
    e.preventDefault();
    if (!epSeries) return;
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch(`/api/series/${epSeries}/episodes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: epTitle, videoUrl: epUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add episode");
      setMsg(`✅ Added EP ${data.episode.number} — “${data.episode.title}”.`);
      setEpTitle("");
      setEpUrl("");
      router.refresh();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-black tracking-tight">Admin — Your Content</h1>
      <p className="mt-1.5 text-sm text-white/55">
        This platform runs only on content <b className="text-white/80">you</b> supply.
        Create a series, then add episodes with the video file URLs (HLS .m3u8) of
        your own dramas.
      </p>

      {msg && (
        <p className="mt-4 rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-4 py-2.5 text-sm text-emerald-200">
          {msg}
        </p>
      )}
      {err && (
        <p className="mt-4 rounded-lg border border-red-400/25 bg-red-400/10 px-4 py-2.5 text-sm text-red-200">
          ⚠️ {err}
        </p>
      )}

      <form onSubmit={createSeries} className="mt-7 rounded-2xl bg-panel p-5">
        <h2 className="font-bold">➕ New series</h2>
        <div className="mt-4 space-y-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title — e.g. The Billionaire's Secret Bride"
            className={inputCls}
          />
          <textarea
            value={synopsis}
            onChange={(e) => setSynopsis(e.target.value)}
            placeholder="Synopsis"
            rows={3}
            className={inputCls}
          />
          <input
            value={poster}
            onChange={(e) => setPoster(e.target.value)}
            placeholder="Poster image URL (optional — a placeholder is used if empty)"
            className={inputCls}
          />
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Tags, comma separated — e.g. Romance, Revenge"
            className={inputCls}
          />
          <button
            disabled={busy}
            className="w-full rounded-full bg-accent py-2.5 text-sm font-bold transition hover:bg-accent/90 disabled:opacity-50"
          >
            {busy ? "Saving…" : "Create series"}
          </button>
        </div>
      </form>

      <form onSubmit={addEpisode} className="mt-5 rounded-2xl bg-panel p-5">
        <h2 className="font-bold">🎞️ Add an episode</h2>
        <div className="mt-4 space-y-3">
          <select
            value={epSeries}
            onChange={(e) => setEpSeries(e.target.value)}
            className={inputCls}
            required
          >
            {series.length === 0 && <option value="">— create a series first —</option>}
            {series.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.episodes.length} episodes)
              </option>
            ))}
          </select>
          <input
            value={epTitle}
            onChange={(e) => setEpTitle(e.target.value)}
            placeholder="Episode title (optional — auto-numbered)"
            className={inputCls}
          />
          <input
            required
            value={epUrl}
            onChange={(e) => setEpUrl(e.target.value)}
            placeholder="Video URL — your .m3u8 file, e.g. https://…/episode1.m3u8"
            className={inputCls}
          />
          <button
            disabled={busy || !epSeries}
            className="w-full rounded-full bg-white/12 py-2.5 text-sm font-bold transition hover:bg-white/20 disabled:opacity-50"
          >
            {busy ? "Saving…" : "Add episode"}
          </button>
        </div>
      </form>

      <h2 className="mt-8 font-bold">📚 Catalog ({series.length})</h2>
      <div className="mt-3 space-y-2 pb-4">
        {series.map((s) => (
          <div
            key={s.id}
            className="flex items-center gap-3 rounded-xl bg-panel px-4 py-3"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={s.poster}
              alt=""
              className="h-14 w-10 rounded-md object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{s.title}</p>
              <p className="text-xs text-white/45">
                {s.episodes.length} episodes · /{s.id}
              </p>
            </div>
            <Link
              href={`/series/${s.id}`}
              className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold transition hover:bg-white/20"
            >
              View
            </Link>
          </div>
        ))}
        {series.length === 0 && (
          <p className="text-sm text-white/50">Nothing here yet — create your first series above.</p>
        )}
      </div>
    </div>
  );
}
