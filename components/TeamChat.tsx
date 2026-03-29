"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { onChatTextareaKeyDown } from "@/lib/chat-textarea-keydown";
import { createClient } from "@/lib/supabase/client";
import type { TeamChatMessage } from "@/lib/chat-types";

function sortAsc(rows: TeamChatMessage[]) {
  return [...rows].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

type Props = {
  teamId: string;
  initialMessages: TeamChatMessage[];
  currentUserId: string;
  isStaff: boolean;
};

export function TeamChat({ teamId, initialMessages, currentUserId, isStaff }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState<TeamChatMessage[]>(() => sortAsc(initialMessages));
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setMessages(sortAsc(initialMessages));
  }, [initialMessages]);

  useEffect(() => {
    const channel = supabase
      .channel(`team-chat-general-${teamId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "team_chat_messages",
          filter: `team_id=eq.${teamId}`,
        },
        (payload) => {
          const row = payload.new as TeamChatMessage;
          if (row.team_media_id != null) return;
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            return sortAsc([...prev, row]);
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, teamId]);

  const send = useCallback(async () => {
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setErr(null);
    const { data, error } = await supabase
      .from("team_chat_messages")
      .insert({ body: text, team_media_id: null, team_id: teamId })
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
        return sortAsc([...prev, data as TeamChatMessage]);
      });
    }
    setBody("");
  }, [body, sending, supabase, teamId]);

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
    <div className="flex h-[min(70vh,32rem)] flex-col overflow-hidden rounded-2xl border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_24px_60px_-28px_rgba(10,22,40,0.45)] ring-1 ring-navy-900/8 surface-light">
      <div className="h-1 shrink-0 bg-gradient-to-r from-carolina via-carolina to-carolina-dark" aria-hidden />
      <div className="flex items-start gap-3 border-b border-zinc-200 bg-zinc-50/90 px-4 py-3">
        <span
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-carolina/12 text-carolina ring-2 ring-carolina/15"
          aria-hidden
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        </span>
        <div>
          <h2 className="text-sm font-bold text-black">Team chat</h2>
          <p className="text-xs text-zinc-700">Part of Team hub — parents and coaches</p>
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {messages.length === 0 ? (
          <p className="px-1 text-center text-sm text-zinc-600">No messages yet. Say hello below.</p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-zinc-100 bg-zinc-50/90 px-3 py-2.5 text-sm shadow-sm"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium text-zinc-800">{m.author_display_name}</span>
                <span className="text-xs tabular-nums text-zinc-500">
                  {new Date(m.created_at).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-zinc-800">{m.body}</p>
              {(m.author_id === currentUserId || isStaff) &&
                (pendingDeleteId === m.id ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setPendingDeleteId(null)} className="btn-sm-neutral">
                      Cancel
                    </button>
                    <button type="button" onClick={() => void remove(m.id)} className="btn-sm-danger">
                      Delete message
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setPendingDeleteId(m.id)} className="btn-sm-danger mt-2">
                    Delete
                  </button>
                ))}
            </div>
          ))
        )}
      </div>
      <div className="border-t border-zinc-200 bg-zinc-50/50 p-4">
        {err ? (
          <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800" role="alert">
            {err}
          </p>
        ) : null}
        <label htmlFor="team-chat-message" className="sr-only">
          Message
        </label>
        <textarea
          id="team-chat-message"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => onChatTextareaKeyDown(e, send)}
          placeholder="Write a message…"
          rows={3}
          maxLength={2000}
          aria-describedby="team-chat-compose-hint"
          className="mb-1.5 w-full resize-none rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 shadow-sm transition placeholder:text-zinc-400 focus:border-carolina focus:outline-none focus:ring-2 focus:ring-carolina/25"
        />
        <p id="team-chat-compose-hint" className="mb-3 text-[11px] leading-snug text-zinc-500">
          Enter to send · Shift+Enter for a new line
        </p>
        <button
          type="button"
          data-busy={sending || undefined}
          disabled={sending || !body.trim()}
          onClick={() => void send()}
          className="btn-primary min-h-10 w-full text-sm"
        >
          {sending ? "Sending…" : "Send message"}
        </button>
      </div>
    </div>
  );
}
