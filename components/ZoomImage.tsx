"use client";

import { useEffect, useState } from "react";
import { CardThumb } from "@/components/CardThumb";

// A card image that opens a full-screen lightbox on click (with Esc / click to close).
export function ZoomImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => src && setOpen(true)}
        className={`group relative block w-full ${src ? "cursor-zoom-in" : "cursor-default"}`}
        aria-label="Zoom card image"
      >
        <div className="aspect-[5/7] overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={alt} className={`h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03] ${className ?? ""}`} />
          ) : (
            <CardThumb src={null} alt={alt} className="h-full w-full" />
          )}
        </div>
        {src && (
          <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
            Zoom
          </span>
        )}
      </button>

      {open && src && (
        <div
          className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center bg-black/80 p-6"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl" />
        </div>
      )}
    </>
  );
}
