"use client";

import type { WatchProgress } from "./types";

const FAV_KEY = "drama:favorites";
const PROGRESS_KEY = "drama:progress";
const POSITION_PREFIX = "drama:position:";

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full / private mode — ignore */
  }
}

/* ---------------- Favorites ---------------- */

export function getFavorites(): string[] {
  return readJSON<string[]>(FAV_KEY, []);
}

export function isFavorite(seriesId: string): boolean {
  return getFavorites().includes(seriesId);
}

export function toggleFavorite(seriesId: string): boolean {
  const favs = getFavorites();
  const next = favs.includes(seriesId)
    ? favs.filter((id) => id !== seriesId)
    : [seriesId, ...favs];
  writeJSON(FAV_KEY, next);
  return next.includes(seriesId);
}

/* ---------------- Continue watching ---------------- */

export function getAllProgress(): Record<string, WatchProgress> {
  return readJSON<Record<string, WatchProgress>>(PROGRESS_KEY, {});
}

export function getProgress(seriesId: string): WatchProgress | undefined {
  return getAllProgress()[seriesId];
}

export function saveProgress(p: WatchProgress) {
  const all = getAllProgress();
  all[p.seriesId] = p;
  writeJSON(PROGRESS_KEY, all);
}

export function clearProgress(seriesId: string) {
  const all = getAllProgress();
  delete all[seriesId];
  writeJSON(PROGRESS_KEY, all);
}

/* ---------------- Per-episode resume position ---------------- */

export function getPosition(episodeId: string): number {
  try {
    return Number(window.localStorage.getItem(POSITION_PREFIX + episodeId)) || 0;
  } catch {
    return 0;
  }
}

export function savePosition(episodeId: string, seconds: number) {
  try {
    window.localStorage.setItem(POSITION_PREFIX + episodeId, String(Math.floor(seconds)));
  } catch {
    /* ignore */
  }
}

export function clearPosition(episodeId: string) {
  try {
    window.localStorage.removeItem(POSITION_PREFIX + episodeId);
  } catch {
    /* ignore */
  }
}
