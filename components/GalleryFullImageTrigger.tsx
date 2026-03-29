"use client";

import { useRef, type ReactNode } from "react";

type Props = {
  src: string;
  alt: string;
  children: ReactNode;
};

export function GalleryFullImageTrigger({ src, alt, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        className="group relative block w-full cursor-zoom-in overflow-hidden border-0 bg-transparent p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carolina focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        aria-label={`View full image: ${alt}`}
        onClick={() => dialogRef.current?.showModal()}
      >
        {children}
      </button>
      <dialog
        ref={dialogRef}
        className="max-h-[95vh] max-w-[min(100vw-2rem,95vw)] rounded-xl border border-white/10 bg-navy-950 p-3 text-zinc-100 shadow-2xl backdrop:bg-black/70 open:flex open:flex-col open:gap-3"
      >
        <div className="flex justify-end">
          <form method="dialog">
            <button
              type="submit"
              className="rounded-md border border-white/20 px-3 py-1.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-white/10"
            >
              Close
            </button>
          </form>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="max-h-[min(90vh,85dvh)] max-w-full object-contain"
        />
      </dialog>
    </>
  );
}
