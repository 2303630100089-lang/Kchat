"use client";

import { SpotifyCard } from "./spotify-card";

export default function SpotifyCardDemo() {
  return (
    <div className="p-4">
      <SpotifyCard
        title="Blinding Lights"
        artist="The Weeknd"
        album="After Hours"
        artwork="https://images.unsplash.com/photo-1485579149621-3123dd979885?w=600&q=80"
        spotifyUrl="https://open.spotify.com/"
        duration="3:20"
        caption="Late-night drive energy."
      />
    </div>
  );
}
