import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// A post's Markdown, as the blog will show it: headings, paragraphs,
// lists, tables, quotes and code blocks.
export function Markdown({ source }: { source: string }) {
  return (
    <div className="prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{source}</ReactMarkdown>
    </div>
  );
}
