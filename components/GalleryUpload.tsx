"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const CAPTION_MAX = 500;

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function UploadTrayIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
      />
    </svg>
  );
}

function Spinner({ className }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className ?? ""}`} fill="none" viewBox="0 0 24 24" aria-hidden>
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

export function GalleryUpload({ teamId }: { teamId: string }) {
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const inputId = "gallery-upload-file";
  const dropHintId = "gallery-upload-drop-hint";
  const dropKbdId = "gallery-upload-kbd-hint";

  const imagePreviewUrl = useMemo(() => {
    if (!file?.type.startsWith("image/")) return null;
    return URL.createObjectURL(file);
  }, [file]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  useEffect(() => {
    return () => {
      if (successTimer.current) clearTimeout(successTimer.current);
    };
  }, []);

  function flashSuccess(text: string) {
    setSuccessMsg(text);
    if (successTimer.current) clearTimeout(successTimer.current);
    successTimer.current = setTimeout(() => setSuccessMsg(null), 4500);
  }

  function validateAndSet(next: File | null) {
    if (!next) return;
    if (!next.type.startsWith("image/") && !next.type.startsWith("video/")) {
      setMsg("Please choose an image or a video file.");
      return;
    }
    setMsg(null);
    setFile(next);
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) validateAndSet(f);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    dragDepth.current = 0;
    setDragActive(false);
    const f = e.dataTransfer.files?.[0];
    if (f) validateAndSet(f);
  }

  function clearSelection() {
    setFile(null);
    if (inputRef.current) inputRef.current.value = "";
    setMsg(null);
  }

  function openFilePicker() {
    if (!loading) inputRef.current?.click();
  }

  function onDropZoneKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    openFilePicker();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || loading) return;
    setLoading(true);
    setMsg(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setMsg("Not signed in");
      setLoading(false);
      return;
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${teamId}/${user.id}/${Date.now()}-${safeName}`;
    const kind = file.type.startsWith("video") ? "video" : "image";
    const { error: upErr } = await supabase.storage.from("team-gallery").upload(path, file, {
      upsert: false,
    });
    if (upErr) {
      const m = upErr.message ?? "";
      setMsg(
        /bucket not found/i.test(m)
          ? "Storage is not set up for Team hub yet. In Supabase → SQL Editor, run supabase/snippets/fix_team_gallery_bucket.sql (or the full supabase/migrations/00007_storage_buckets.sql)."
          : m,
      );
      setLoading(false);
      return;
    }
    const { error: insErr } = await supabase.from("team_media").insert({
      team_id: teamId,
      uploaded_by: user.id,
      storage_path: path,
      mime_type: file.type,
      kind,
      caption: caption.trim() || null,
    });
    setLoading(false);
    if (insErr) {
      setMsg(insErr.message);
      return;
    }
    setCaption("");
    clearSelection();
    flashSuccess("Uploaded. It will appear as published after staff review, or immediately if you are staff.");
    router.refresh();
  }

  return (
    <section
      className="surface-light overflow-hidden rounded-2xl border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_24px_60px_-28px_rgba(10,22,40,0.45)] ring-1 ring-navy-900/8"
      aria-labelledby="hub-upload-heading"
    >
      <div className="h-1 bg-gradient-to-r from-carolina via-carolina to-carolina-dark" aria-hidden />
      <div className="p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-carolina/12 text-carolina ring-2 ring-carolina/20"
          aria-hidden
        >
          <UploadTrayIcon className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <h2 id="hub-upload-heading" className="text-xl font-bold tracking-tight text-black">
            Add a photo or video
          </h2>
          <p id={dropHintId} className="text-sm leading-relaxed text-zinc-600">
            One file per upload. Max size depends on your plan.
          </p>
          <p id={dropKbdId} className="sr-only">
            To choose a file with the keyboard, move focus to the drop zone and press Enter or Space.
          </p>
        </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-6" aria-busy={loading}>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/*,video/*"
          onChange={onFileChange}
          className="team-hub-file-input"
          tabIndex={-1}
          disabled={loading}
          aria-label="Choose image or video file"
        />

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-800">File</p>
          <div
            role="region"
            aria-label="Choose or drop a file"
            aria-describedby={`${dropHintId} ${dropKbdId}`}
            tabIndex={0}
            onKeyDown={onDropZoneKeyDown}
            onDragEnter={(e) => {
              e.preventDefault();
              dragDepth.current += 1;
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              dragDepth.current = Math.max(0, dragDepth.current - 1);
              if (dragDepth.current === 0) setDragActive(false);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "copy";
            }}
            onDrop={onDrop}
            className={[
              "relative min-h-[11rem] rounded-2xl border-2 border-dashed px-5 py-8 text-center outline-none transition-all duration-200 sm:min-h-[12rem]",
              "focus-visible:ring-2 focus-visible:ring-carolina focus-visible:ring-offset-2 focus-visible:ring-offset-white",
              dragActive
                ? "scale-[1.01] border-carolina bg-carolina/[0.08] shadow-[inset_0_0_0_1px_rgba(75,156,211,0.2)]"
                : "border-zinc-300/90 bg-zinc-50 hover:border-carolina/40 hover:bg-white",
              loading && "pointer-events-none opacity-60",
            ].join(" ")}
          >
            {file ? (
              <div className="mx-auto flex max-w-md flex-col items-center gap-4">
                {imagePreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imagePreviewUrl}
                    alt=""
                    className="max-h-40 w-full max-w-xs rounded-xl object-cover shadow-md ring-1 ring-black/5"
                  />
                ) : (
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-carolina/10 text-carolina">
                    <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m15.75 10.5 4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z"
                      />
                    </svg>
                  </span>
                )}
                <div className="space-y-1">
                  <p className="break-all text-sm font-medium text-zinc-800">{file.name}</p>
                  <p className="text-xs text-zinc-500">
                    {file.type.startsWith("video") ? "Video" : "Image"} · {formatSize(file.size)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="btn-secondary text-xs"
                    disabled={loading}
                  >
                    Replace file
                  </button>
                  <button type="button" onClick={clearSelection} className="btn-ghost text-xs" disabled={loading}>
                    Clear
                  </button>
                </div>
              </div>
            ) : (
              <div className="mx-auto flex max-w-sm flex-col items-center gap-4">
                <span
                  className={[
                    "flex h-14 w-14 items-center justify-center rounded-2xl transition-colors",
                    dragActive ? "bg-carolina/20 text-carolina" : "bg-zinc-200/60 text-zinc-500",
                  ].join(" ")}
                  aria-hidden
                >
                  <UploadTrayIcon className="h-7 w-7" />
                </span>
                <div className="space-y-1">
                  <p className="text-base font-medium text-zinc-900">Drop your file here</p>
                  <p className="text-sm text-zinc-600">or browse from your device</p>
                </div>
                <button
                  type="button"
                  onClick={openFilePicker}
                  className="btn-secondary px-5 py-2.5 text-sm font-medium shadow-sm"
                  disabled={loading}
                >
                  Browse files
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor="gallery-caption" className="text-xs font-semibold uppercase tracking-wider text-zinc-800">
              Caption <span className="font-normal normal-case text-zinc-600">(optional)</span>
            </label>
            <span className="tabular-nums text-xs text-zinc-400" aria-live="polite">
              {caption.length}/{CAPTION_MAX}
            </span>
          </div>
          <input
            id="gallery-caption"
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Add a short description…"
            maxLength={CAPTION_MAX}
            disabled={loading}
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 shadow-sm transition placeholder:text-zinc-400 focus:border-carolina focus:outline-none focus:ring-2 focus:ring-carolina/25 disabled:opacity-60"
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-zinc-100 pt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <button
            type="submit"
            data-busy={loading || undefined}
            className="btn-primary order-2 flex min-h-11 w-full items-center justify-center gap-2 px-6 text-sm font-semibold shadow-md sm:order-1 sm:w-auto sm:min-w-[12rem]"
            disabled={!file || loading}
          >
            {loading ? (
              <>
                <Spinner className="h-4 w-4 text-white" />
                Uploading…
              </>
            ) : (
              "Add to Team hub"
            )}
          </button>
          {!file ? (
            <p className="order-1 text-center text-xs leading-relaxed text-zinc-600 sm:order-2 sm:max-w-xs sm:text-left">
              Select a file to enable upload. You can add a caption before sending.
            </p>
          ) : (
            <p className="order-1 text-center text-xs text-zinc-600 sm:order-2 sm:text-left">
              Ready to upload{caption.trim() ? " — caption will be saved." : "."}
            </p>
          )}
        </div>

        {successMsg ? (
          <p
            className="rounded-xl border border-emerald-200/90 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            role="status"
            aria-live="polite"
          >
            {successMsg}
          </p>
        ) : null}

        {msg ? (
          <p className="rounded-xl border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {msg}
          </p>
        ) : null}
        </form>
      </div>
    </section>
  );
}
