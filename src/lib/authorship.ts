// How a post was written, with the meaning each label shows on hover.
// Borrowed from reboot.dev's editor.
export const AUTHORSHIP: Record<string, { label: string; meaning: string }> = {
  human: {
    label: "Human written",
    meaning:
      "A human wrote it. AI was limited to research, critique, or spelling and grammar, with no AI-written passages or structure kept.",
  },
  human_and_ai: {
    label: "Human and AI written",
    meaning:
      "A human and AI both contributed substantial wording or structure, such as a human draft substantially rewritten by AI, or the reverse.",
  },
  ai: {
    label: "AI written",
    meaning:
      "AI wrote substantially all of the text and structure from a human brief, with human changes limited to corrections and light editing.",
  },
};

export const HUMAN_EDITED = {
  label: "Human edited",
  meaning: "A person on the Mokira team edited and checked this post before it was published.",
};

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
