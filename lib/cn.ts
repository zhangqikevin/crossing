// Minimal classnames joiner — no external deps. Filters falsy, dedupes whitespace.
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}
