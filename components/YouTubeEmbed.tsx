type YouTubeEmbedProps = {
  videoId?: string | null;
  channelId?: string | null;
  title?: string;
};

const allow =
  "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";

export function YouTubeEmbed({ videoId, channelId, title = "YouTube video" }: YouTubeEmbedProps) {
  const src = channelId
    ? `https://www.youtube.com/embed/live_stream?channel=${encodeURIComponent(channelId)}`
    : videoId
      ? `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`
      : null;
  if (!src) return null;

  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black shadow-lg">
      <iframe
        title={title}
        src={src}
        className="h-full w-full"
        allow={allow}
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
