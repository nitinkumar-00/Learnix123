import { useState } from 'react';
import { ExternalLink, PlayCircle } from 'lucide-react';

// Starting video IDs for verified playlists so iframe loads directly into Lecture 1 + playlist drawer
const KNOWN_PLAYLIST_STARTER_VIDEOS = {
  'PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz': 'EAR7De6Goz4', // Striver A2Z DSA Course - L1
  'PLxCzCOWd7aiGz9donHRrE9I3Mwn6XdP8p': 'bkSWJJZNgf8', // Gate Smashers OS - Lec 1
  'PLxCzCOWd7aiFAN6I8CuViBuCdJgiOkT2Y': 'kBdlM6hNDAE', // Gate Smashers DBMS - Lec 1
  'PLxCzCOWd7aiGFBD2-2joCpWOLUrDLvVV_': 'JFF2vJaN0Cw', // Gate Smashers CN - Lec 1
  'PL9gnSGHSqcno1G3XjUbwzXHL8_EttOuKk': 'BSVKUk58K6U', // Kunal Kushwaha OOP - Lec 1
};

export function parseYouTubeEmbedUrl(rawUrl, { noCookie = false } = {}) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const domain = noCookie ? 'https://www.youtube-nocookie.com' : 'https://www.youtube.com';

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const videoId = url.pathname.replace(/^\//, '').split('/')[0];
      const listId = url.searchParams.get('list');
      if (!videoId) return null;
      return listId
        ? `${domain}/embed/${encodeURIComponent(videoId)}?list=${encodeURIComponent(listId)}&rel=0`
        : `${domain}/embed/${encodeURIComponent(videoId)}?rel=0`;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const listId = url.searchParams.get('list');
      const vId = url.searchParams.get('v');

      if (vId) {
        return listId
          ? `${domain}/embed/${encodeURIComponent(vId)}?list=${encodeURIComponent(listId)}&rel=0`
          : `${domain}/embed/${encodeURIComponent(vId)}?rel=0`;
      }

      if (url.pathname.startsWith('/playlist') && listId) {
        const starter = KNOWN_PLAYLIST_STARTER_VIDEOS[listId];
        if (starter) {
          return `${domain}/embed/${encodeURIComponent(starter)}?list=${encodeURIComponent(listId)}&rel=0`;
        }
        return `${domain}/embed/videoseries?list=${encodeURIComponent(listId)}&rel=0`;
      }

      const segments = url.pathname.split('/').filter(Boolean);
      if (['embed', 'shorts', 'live'].includes(segments[0]) && segments[1]) {
        return listId
          ? `${domain}/embed/${encodeURIComponent(segments[1])}?list=${encodeURIComponent(listId)}&rel=0`
          : `${domain}/embed/${encodeURIComponent(segments[1])}?rel=0`;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function YouTubeEmbed({ url, title = 'Course Video Player', emptyHint }) {
  const [noCookie, setNoCookie] = useState(false);
  const embedUrl = parseYouTubeEmbedUrl(url, { noCookie });

  if (!url) {
    return (
      <div className="aspect-video w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <PlayCircle className="w-10 h-10 text-blue-600 mb-2" />
        <p className="text-sm font-semibold text-slate-900">
          No video or playlist linked for this module yet
        </p>
        <p className="text-xs text-slate-500 mt-1 max-w-md">
          {emptyHint ||
            'Click "Add YouTube Link" above to embed any YouTube video or full course playlist right here.'}
        </p>
      </div>
    );
  }

  if (!embedUrl) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <PlayCircle className="w-8 h-8 text-blue-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-slate-900">{title}</p>
            <p className="text-xs text-slate-500 break-all">{url}</p>
          </div>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 shrink-0"
        >
          <span>Watch Video</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="aspect-video w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-900 shadow-sm">
        <iframe
          key={embedUrl}
          className="w-full h-full"
          src={embedUrl}
          title={title}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-0.5">
        <div className="flex items-center gap-3">
          <span>Embedded Player</span>
          <button
            type="button"
            onClick={() => setNoCookie((v) => !v)}
            className="text-blue-600 hover:underline font-medium"
          >
            {noCookie ? 'Switch to Standard Player' : 'Try No-Cookie Player'}
          </button>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
        >
          <span>Open on YouTube</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}

export default YouTubeEmbed;
