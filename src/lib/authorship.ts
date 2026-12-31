// A post's kind and date, as readers see them.
export const KINDS: Record<string, string> = {
  how_to: "How-to",
  perspective: "Perspective",
};

// An ISO 8601 moment as a day, e.g. "November 28, 2026".
export function formatDay(iso: string): string {
  if (!iso) return "";
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return iso;
  return when.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
