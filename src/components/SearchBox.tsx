"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function SearchBox({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);

  useEffect(() => setValue(initial), [initial]);

  function submit(e: FormEvent) {
    e.preventDefault();
    router.push(value.trim() ? `/search?q=${encodeURIComponent(value.trim())}` : "/search");
  }

  return (
    <form onSubmit={submit} className="mt-4 flex gap-2">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search titles, genres, stories…"
        autoFocus
        className="flex-1 rounded-full border border-white/10 bg-panel px-5 py-2.5 text-sm outline-none placeholder:text-white/35 focus:border-accent/60"
      />
      <button
        type="submit"
        className="rounded-full bg-accent px-5 py-2.5 text-sm font-bold transition hover:bg-accent/90"
      >
        Search
      </button>
    </form>
  );
}
