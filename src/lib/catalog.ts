import { promises as fs } from "fs";
import path from "path";
import type { Catalog, Episode, Series } from "./types";

const DATA_FILE = path.join(process.cwd(), "data", "catalog.json");

async function readCatalog(): Promise<Catalog> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Catalog;
    if (!parsed || !Array.isArray(parsed.series)) return { series: [] };
    return parsed;
  } catch {
    return { series: [] };
  }
}

async function writeCatalog(catalog: Catalog): Promise<void> {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(catalog, null, 2), "utf8");
}

export async function getAllSeries(): Promise<Series[]> {
  const catalog = await readCatalog();
  return catalog.series;
}

export async function getSeries(id: string): Promise<Series | undefined> {
  const catalog = await readCatalog();
  return catalog.series.find((s) => s.id === id);
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "series";
}

export async function createSeries(input: {
  title: string;
  synopsis?: string;
  poster?: string;
  tags?: string[];
}): Promise<Series> {
  const catalog = await readCatalog();
  let id = slugify(input.title);
  let n = 2;
  while (catalog.series.some((s) => s.id === id)) {
    id = `${slugify(input.title)}-${n++}`;
  }
  const series: Series = {
    id,
    title: input.title.trim(),
    synopsis: (input.synopsis || "").trim(),
    poster: (input.poster || "").trim() || "/posters/placeholder.svg",
    tags: (input.tags || []).map((t) => t.trim()).filter(Boolean),
    year: new Date().getFullYear(),
    views: 0,
    createdAt: new Date().toISOString(),
    episodes: [],
  };
  catalog.series.unshift(series);
  await writeCatalog(catalog);
  return series;
}

export async function addEpisode(
  seriesId: string,
  input: { title?: string; videoUrl: string }
): Promise<Episode | null> {
  const catalog = await readCatalog();
  const series = catalog.series.find((s) => s.id === seriesId);
  if (!series) return null;
  const number = series.episodes.length + 1;
  const episode: Episode = {
    id: `${seriesId}-ep-${number}`,
    number,
    title: (input.title || "").trim() || `Episode ${number}`,
    videoUrl: input.videoUrl.trim(),
  };
  series.episodes.push(episode);
  await writeCatalog(catalog);
  return episode;
}

export function searchSeries(series: Series[], query: string): Series[] {
  const q = query.trim().toLowerCase();
  if (!q) return series;
  return series.filter(
    (s) =>
      s.title.toLowerCase().includes(q) ||
      s.synopsis.toLowerCase().includes(q) ||
      s.tags.some((t) => t.toLowerCase().includes(q))
  );
}
