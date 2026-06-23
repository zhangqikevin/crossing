"use client";

import { useState } from "react";
import { PokeBallOutline } from "@/components/PokeBall";

export function CardThumb({
  src,
  alt,
  className = "h-14 w-10",
  bare = false,
}: {
  src?: string | null;
  alt?: string | null;
  className?: string;
  bare?: boolean; // drop the rounded-md border so a parent container controls framing (full-bleed)
}) {
  const [broken, setBroken] = useState(false);
  const frame = bare ? "" : "rounded-md border border-slate-200";
  if (!src || broken) {
    return (
      <div className={`grid shrink-0 place-items-center bg-slate-50 text-slate-300 ${frame} ${className}`}>
        <PokeBallOutline className="h-1/2 w-1/2" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt ?? ""}
      loading="lazy"
      onError={() => setBroken(true)}
      className={`shrink-0 object-cover ${frame} ${className}`}
    />
  );
}
