export type TeamChatMessage = {
  id: string;
  created_at: string;
  author_id: string;
  author_display_name: string;
  body: string;
  team_media_id: string | null;
  team_id?: string | null;
};
