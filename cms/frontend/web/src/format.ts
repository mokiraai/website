// Dates as people read them, and the words for a post's state.

export const AUTHORSHIP: Record<string, string> = {
  human: "Human written",
  human_and_ai: "Human and AI written",
  ai: "AI written",
};

export const KINDS: Record<string, string> = {
  how_to: "How-to",
  perspective: "Perspective",
};

// "November 28, 2026", in UTC, as the blog shows it.
export function formatDay(iso: string): string {
  if (!iso) return "";
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return iso;
  return when.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

// "Nov 28, 2:30 PM", in the reader's own time.
export function formatWhen(iso: string): string {
  if (!iso) return "";
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return iso;
  return when.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

// An address from a title: "Running a model on your Mac" → "running-a-model-on-your-mac".
export function slugFrom(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export type Status = "draft" | "changes" | "live";

// Where a post is: a draft (not published), published with changes since,
// or published as it reads. Published posts go live from the Website page.
export function statusOf(post: { isPublished: boolean; draftChanged: boolean }): Status {
  if (!post.isPublished) return "draft";
  return post.draftChanged ? "changes" : "live";
}

export const STATUS_WORDS: Record<Status, string> = {
  draft: "Draft",
  changes: "Changes not published",
  live: "Published",
};
