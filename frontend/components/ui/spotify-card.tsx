"use client";

import Link from "next/link";
import { Play, ExternalLink } from "lucide-react";
import { SiSpotify } from "@icons-pack/react-simple-icons";

export interface SpotifyCardProps {
  title?: string;
  artist?: string;
  album?: string;
  artwork?: string;
  spotifyUrl?: string;
  duration?: string;
  caption?: string;
}

export function SpotifyCard({
  title = "Untitled Track",
  artist = "Unknown Artist",
  album,
  artwork,
  spotifyUrl = "https://open.spotify.com/",
  duration,
  caption,
}: SpotifyCardProps) {
  return (
    <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950 via-zinc-950 to-black p-4 text-white shadow-2xl">
      <div className="mb-3 flex items-center justify-between">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-200">
          <SiSpotify size={14} />
          Spotify Share
        </div>
        {duration ? <span className="text-xs text-emerald-100/80">{duration}</span> : null}
      </div>

      <div className="flex gap-4">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-white/5">
          {artwork ? (
            <img src={artwork} alt={title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-emerald-300">
              <SiSpotify size={26} />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-black text-white">{title}</p>
          <p className="truncate text-sm font-medium text-emerald-200">{artist}</p>
          {album ? <p className="mt-1 truncate text-xs text-zinc-300">{album}</p> : null}
          {caption ? <p className="mt-2 line-clamp-2 text-xs text-zinc-300">{caption}</p> : null}
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <Link
          href={spotifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3 py-2 text-sm font-bold text-black transition hover:bg-emerald-400"
        >
          <Play size={15} fill="currentColor" />
          Play on Spotify
        </Link>
        <Link
          href={spotifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-xl border border-white/15 px-3 py-2 text-zinc-100 transition hover:bg-white/10"
          aria-label="Open Spotify link"
        >
          <ExternalLink size={16} />
        </Link>
      </div>
    </div>
  );
}
