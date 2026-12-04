export interface Episode {
  id: string;
  number: number;
  title: string;
  /** HLS (.m3u8) URL of an owner-supplied video file. */
  videoUrl: string;
}

export interface Series {
  id: string;
  title: string;
  synopsis: string;
  poster: string;
  tags: string[];
  year: number;
  /** Manual popularity score used for the Trending rail. */
  views: number;
  createdAt: string; // ISO date
  episodes: Episode[];
}

export interface Catalog {
  series: Series[];
}

/** One entry of the viewer's continue-watching state (localStorage). */
export interface WatchProgress {
  seriesId: string;
  episodeId: string;
  episodeNumber: number;
  /** seconds into the episode */
  position: number;
  duration: number;
  updatedAt: number; // epoch ms
}
