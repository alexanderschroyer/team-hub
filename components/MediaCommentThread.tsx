"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { onChatTextareaKeyDown } from "@/lib/chat-textarea-keydown";
import { createClient } from "@/lib/supabase/client";
import type { TeamChatMessage } from "@/lib/chat-types";

type Props = {
  teamId: string;
  mediaId: string;
  currentUserId: string;
  isStaff: boolean;
  defaultExpanded?: boolean;
};

export function MediaCommentThread({
  teamId,
  mediaId,
  currentUserId,
  isStaff,
  defaultExpanded = false,
}: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(defaultExpanded);
  const [messages, setMessages] = useState<TeamChatMessage[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const composeHintId = useId();

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    void (async () => {
      const { data, error } = await supabase
        .from("team_chat_messages")
        .select("id, created_at, author_id, author_display_name, body, team_media_id")
        .eq("team_media_id", mediaId)
        .order("created_at", { ascending: true })
        .limit(100);
      if (cancelled) return;
      if (error) {
        setErr(error.message);
        return;
      }
      setMessages((data ?? []) as TeamChatMessage[]);
      setLoaded(true);
    })();

    const filter = `team_media_id=eq.${mediaId}`;
    const channel = supabase
      .channel(`media-thread-${mediaId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "team_chat_messages",
          filter,
        },
        (payload) => {
          const row = payload.new as TeamChatMessage & { team_id?: string };
          if (row.team_id != null && row.team_id !== teamId) return;
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            return [...prev, row];
          });
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [open, mediaId, supabase, teamId]);

  const send = useCallback(async () => {
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setErr(null);
    const { data, error } = await supabase
      .from("team_chat_messages")
      .insert({ body: text, team_media_id: mediaId, team_id: teamId })
      .select("id, created_at, author_id, author_display_name, body, team_media_id")
      .single();
    setSending(false);
    if (error) {
      setErr(error.message);
      return;
    }
    if (data) {
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) return prev;
        return [...prev, data as TeamChatMessage];
      });
    }
    setBody("");
  }, [body, mediaId, sending, supabase, teamId]);

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("team_chat_messages").delete().eq("id", id);
      if (error) {
        setErr(error.message);
        return;
      }
      setPendingDeleteId(null);
      setMessages((prev) => prev.filter((m) => m.id !== id));
    },
    [supabase],
  );

  return (
    <div className="border-t border-zinc-100 pt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="btn-ghost -ml-1 text-xs font-medium"
      >
        {open ? "Hide comments" : "Comments"}
        {!open && loaded ? ` (${messages.length})` : null}
      </button>
      {open && (
        <div className="mt-3 space-y-2">
          {err ? (
            <p className="rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-xs text-red-800" role="alert">
              {err}
            </p>
          ) : null}
          {!loaded && <p className="text-xs text-zinc-500">Loading…</p>}
          {loaded && messages.length === 0 && <p className="text-xs text-zinc-500">No comments yet.</p>}
          {messages.map((m) => (
            <div
              key={m.id}
              className="rounded-lg border border-zinc-100 bg-zinc-50/90 px-2.5 py-2 text-xs shadow-sm"
            >
              <div className="flex flex-wrap justify-between gap-1">
                <span className="font-medium text-zinc-800">{m.author_display_name}</span>
                <span className="tabular-nums text-zinc-500">
                  {new Date(m.created_at).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="mt-0.5 whitespace-pre-wrap text-zinc-800">{m.body}</p>
              {(m.author_id === currentUserId || isStaff) &&
                (pendingDeleteId === m.id ? (
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setPendingDeleteId(null)} className="btn-sm-neutral">
                      Cancel
                    </button>
                    <button type="button" onClick={() => void remove(m.id)} className="btn-sm-danger">
                      Delete
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setPendingDeleteId(m.id)} className="btn-sm-danger mt-1.5">
                    Delete
                  </button>
                ))}
            </div>
          ))}
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => onChatTextareaKeyDown(e, send)}
            placeholder="Add a comment…"
            rows={2}
            maxLength={2000}
            aria-describedby={composeHintId}
            className="mb-1 w-full resize-none rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 shadow-sm transition placeholder:text-zinc-400 focus:border-carolina focus:outline-none focus:ring-2 focus:ring-carolina/25"
          />
          <p id={composeHintId} className="mb-1.5 text-[10px] leading-snug text-zinc-500">
            Enter to send · Shift+Enter new line
          </p>
          <button
            type="button"
            disabled={sending || !body.trim()}
            onClick={() => void send()}
            className="btn-primary text-xs"
          >
            {sending ? "Posting…" : "Post comment"}
          </button>
        </div>
      )}
    </div>
  );
}
