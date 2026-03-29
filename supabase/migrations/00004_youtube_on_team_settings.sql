-- Optional YouTube embed config for public /watch page
ALTER TABLE public.team_settings
  ADD COLUMN IF NOT EXISTS youtube_video_id text,
  ADD COLUMN IF NOT EXISTS youtube_channel_id text;
