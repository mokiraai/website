// The little Markdown a release note's line uses, as HTML: `code`,
// [links](url) and **bold**. Everything else is escaped, so a note can
// never inject markup.
const escape = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function inlineMarkdown(text: string): string {
  // Code spans first, so nothing inside one is read as a link or bold.
  return text
    .split(/(`[^`]+`)/)
    .map((part) => {
      if (part.startsWith("`") && part.endsWith("`") && part.length > 1) {
        return `<code>${escape(part.slice(1, -1))}</code>`;
      }
      return escape(part)
        .replace(
          /\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g,
          (_, label: string, url: string) => `<a href="${url}">${label}</a>`,
        )
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    })
    .join("");
}
