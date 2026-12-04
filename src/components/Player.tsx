"use client";

import Hls from "hls.js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Series } from "@/lib/types";
import {
  clearPosition,
  getPosition,
  savePosition,
  saveProgress,
} from "@/lib/store";

function fmt(t: number) {
  if (!isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function Player({
  series,
  episodeNumber,
}: {
  series: Series;
  episodeNumber: number;
}) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const saveTimer = useRef<number>(0);

  const episode = useMemo(
    () =>
      series.episodes.find((e) => e.number === episodeNumber) ??
      series.episodes[0],
    [series, episodeNumber]
  );
  const next = series.episodes.find((e) => e.number === episode.number + 1);
  const prev = series.episodes.find((e) => e.number === episode.number - 1);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(true);

  const goTo = useCallback(
    (n: number) => router.push(`/watch/${series.id}/${n}`),
    [router, series.id]
  );

  /* ---------- attach stream, restore resume position ---------- */
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !episode) return;
    setError(null);
    let destroyed = false;

    const startAt = getPosition(episode.id);
    const applyResume = () => {
      if (!destroyed && startAt > 5 && video.duration && startAt < video.duration - 5) {
        video.currentTime = startAt;
      }
    };

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = episode.videoUrl;
      video.addEventListener("loadedmetadata", applyResume, { once: true });
    } else if (Hls.isSupported()) {
      const hls = new Hls({ capLevelToPlayerSize: true });
      hlsRef.current = hls;
      hls.loadSource(episode.videoUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        applyResume();
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) setError("This stream could not be loaded.");
      });
    } else {
      setError("HLS is not supported in this browser.");
    }

    video.play().catch(() => {});
    return () => {
      destroyed = true;
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [episode]);

  /* ---------- prefetch next episode playlist ---------- */
  useEffect(() => {
    if (!next) return;
    const t = setTimeout(() => {
      fetch(next.videoUrl, { mode: "cors" }).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [next]);

  /* ---------- persist position + continue-watching ---------- */
  const persist = useCallback(() => {
    const video = videoRef.current;
    if (!video || !episode) return;
    if (video.currentTime > 0) {
      savePosition(episode.id, video.currentTime);
      saveProgress({
        seriesId: series.id,
        episodeId: episode.id,
        episodeNumber: episode.number,
        position: video.currentTime,
        duration: video.duration || 0,
        updatedAt: Date.now(),
      });
    }
  }, [episode, series.id]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onTime = () => {
      setTime(video.currentTime);
      if (video.duration) setDuration(video.duration);
      const now = Date.now();
      if (now - saveTimer.current > 4000) {
        saveTimer.current = now;
        persist();
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => {
      setPlaying(false);
      persist();
    };
    const onEnded = () => {
      if (episode) clearPosition(episode.id);
      if (next) goTo(next.number);
    };
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("ended", onEnded);
    return () => {
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("ended", onEnded);
    };
  }, [episode, next, goTo, persist]);

  /* ---------- keyboard controls ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const video = videoRef.current;
      if (!video) return;
      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          video.paused ? video.play() : video.pause();
          break;
        case "ArrowRight":
          video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
          break;
        case "ArrowLeft":
          video.currentTime = Math.max(0, video.currentTime - 10);
          break;
        case "ArrowDown":
          e.preventDefault();
          if (next) goTo(next.number);
          break;
        case "ArrowUp":
          e.preventDefault();
          if (prev) goTo(prev.number);
          break;
        case "f":
          document.fullscreenElement
            ? document.exitFullscreen()
            : video.requestFullscreen?.().catch(() => {});
          break;
        case "m":
          video.muted = !video.muted;
          setMuted(video.muted);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, goTo]);

  useEffect(() => {
    const t = setTimeout(() => setShowHint(false), 5000);
    return () => clearTimeout(t);
  }, []);

  if (!episode) {
    return (
      <div className="grid min-h-screen place-items-center text-white/60">
        No episodes yet. Add some from the Admin page.
      </div>
    );
  }

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    v.paused ? v.play() : v.pause();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black">
      {/* 9:16 stage */}
      <div className="relative aspect-stage h-full max-h-screen w-auto max-w-full overflow-hidden bg-black sm:rounded-xl" style={{ width: "min(100vw, calc(100vh * 9 / 16))" }}>
        <video
          ref={videoRef}
          className="h-full w-full object-contain"
          playsInline
          muted={muted}
          onClick={togglePlay}
          poster={series.poster}
        />

        {/* center play indicator */}
        {!playing && !error && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 grid place-items-center bg-black/25"
            aria-label="Play"
          >
            <span className="grid h-16 w-16 place-items-center rounded-full bg-accent/90 text-2xl text-white shadow-xl">
              ▶
            </span>
          </button>
        )}

        {error && (
          <div className="absolute inset-0 grid place-items-center bg-black/70 p-6 text-center">
            <div>
              <p className="text-3xl">⚠️</p>
              <p className="mt-2 text-sm text-white/80">{error}</p>
              <p className="mt-1 text-xs text-white/45">
                Check the video URL for this episode in /admin.
              </p>
            </div>
          </div>
        )}

        {/* top bar */}
        <div className="absolute inset-x-0 top-0 flex items-start gap-2 bg-gradient-to-b from-black/70 to-transparent p-3 pb-8">
          <Link
            href={`/series/${series.id}`}
            className="rounded-full bg-black/45 px-3 py-1.5 text-sm backdrop-blur"
            aria-label="Back to series"
          >
            ←
          </Link>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{series.title}</p>
            <p className="text-xs text-white/60">
              EP {episode.number} · {episode.title}
            </p>
          </div>
        </div>

        {/* right action rail */}
        <div className="absolute bottom-28 right-2 flex flex-col items-center gap-4">
          <button
            onClick={() => setDrawer(true)}
            className="flex flex-col items-center gap-1 text-white/90"
            aria-label="Episodes"
          >
            <span className="grid h-11 w-11 place-items-center rounded-full bg-black/45 text-lg backdrop-blur">▦</span>
            <span className="text-[10px] font-medium">Episodes</span>
          </button>
          <button
            onClick={() => {
              const v = videoRef.current;
              if (v) {
                v.muted = !v.muted;
                setMuted(v.muted);
              }
            }}
            className="flex flex-col items-center gap-1 text-white/90"
            aria-label="Mute"
          >
            <span className="grid h-11 w-11 place-items-center rounded-full bg-black/45 text-lg backdrop-blur">
              {muted ? "🔇" : "🔊"}
            </span>
            <span className="text-[10px] font-medium">{muted ? "Muted" : "Sound"}</span>
          </button>
          {next && (
            <button
              onClick={() => goTo(next.number)}
              className="flex flex-col items-center gap-1 text-white/90"
              aria-label="Next episode"
            >
              <span className="grid h-11 w-11 place-items-center rounded-full bg-accent text-lg shadow-lg shadow-accent/40">⏭</span>
              <span className="text-[10px] font-medium">Next EP</span>
            </button>
          )}
        </div>

        {/* bottom controls */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-10">
          {showHint && (
            <p className="mb-2 hidden text-[11px] text-white/50 md:block">
              Space play/pause · ←/→ seek 10s · ↑/↓ switch episode · F fullscreen · M mute
            </p>
          )}
          <div className="flex items-center gap-2 text-[11px] font-medium text-white/85">
            <span>{fmt(time)}</span>
            <input
              type="range"
              className="seek flex-1"
              min={0}
              max={duration || 0}
              step={0.1}
              value={time}
              onChange={(e) => {
                const v = videoRef.current;
                if (v) v.currentTime = Number(e.target.value);
              }}
              aria-label="Seek"
            />
            <span>{fmt(duration)}</span>
          </div>
          <p className="mt-2 line-clamp-1 text-xs text-white/55">
            {next
              ? `Up next: EP ${next.number} — plays automatically`
              : "Final episode of this series"}
          </p>
        </div>

        {/* episode drawer */}
        {drawer && (
          <div className="absolute inset-0 z-10 flex flex-col bg-black/92 backdrop-blur-sm">
            <div className="flex items-center justify-between p-4">
              <h3 className="font-bold">
                Episodes · {series.episodes.length}
              </h3>
              <button
                onClick={() => setDrawer(false)}
                className="rounded-full bg-white/10 px-3 py-1 text-sm"
              >
                ✕ Close
              </button>
            </div>
            <div className="grid flex-1 grid-cols-4 content-start gap-2 overflow-y-auto p-4 pt-0 sm:grid-cols-5">
              {series.episodes.map((e) => (
                <button
                  key={e.id}
                  onClick={() => goTo(e.number)}
                  className={`rounded-lg py-3 text-sm font-semibold transition ${
                    e.number === episode.number
                      ? "bg-accent text-white"
                      : "bg-white/10 text-white/80 hover:bg-white/20"
                  }`}
                >
                  {e.number}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
