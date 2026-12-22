import type { Citation } from '@/context/NotebookContext';

function getVideoId(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase();
    const id = host === 'youtu.be' ? url.pathname.split('/')[1]
      : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)
        ? (url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1])
        : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function YouTubeClip({ citation }: { citation: Citation }) {
  const videoId = getVideoId(citation.url);
  const start = citation.startTimeSeconds;
  const end = citation.endTimeSeconds;
  if (!videoId || start == null || end == null || !Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) return null;

  return (
    <div className="mb-4 space-y-2">
        <div className="aspect-video overflow-hidden rounded-lg border border-zinc-800">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?start=${Math.floor(start)}&end=${Math.ceil(end)}&controls=1&rel=0`}
            title={`Cited clip: ${citation.sourceTitle}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      <p className="text-xs text-zinc-400">{citation.startTime ?? `${start}s`} – {citation.endTime ?? `${end}s`}</p>
    </div>
  );
}
