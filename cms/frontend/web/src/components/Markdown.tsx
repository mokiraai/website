import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkSmartypants from "remark-smartypants";

// A post's Markdown, as the blog will show it: headings, paragraphs,
// lists, tables, quotes and code blocks. Straight quotes and dashes turn
// typographic, as the website's build turns them.
export function Markdown({ source }: { source: string }) {
  return (
    <div className="prose">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkSmartypants]}>{source}</ReactMarkdown>
    </div>
  );
}
