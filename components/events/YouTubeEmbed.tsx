'use client';

import { useState } from 'react';
import { youtubeEmbedUrl, youtubeThumbnailUrl } from '@/lib/eventUtils';

/**
 * Click-to-load YouTube player. Until clicked it is only a thumbnail
 * image, so a page with several videos doesn't download several players
 * (each YouTube iframe is ~1MB of script).
 */
export function YouTubeEmbed({ videoId, title }: { videoId: string; title: string }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="facet relative aspect-video overflow-hidden bg-primary">
      {playing ? (
        <iframe
          src={youtubeEmbedUrl(videoId)}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary"
          aria-label={`Play video: ${title}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={youtubeThumbnailUrl(videoId)}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-primary/70 via-primary/20 to-transparent" aria-hidden="true" />
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="relative flex h-20 w-20 items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-secondary/40 transition-transform duration-500 group-hover:scale-125" />
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-primary shadow-xl transition-transform duration-300 group-hover:scale-110">
                <span className="material-symbols-outlined text-4xl">play_arrow</span>
              </span>
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
