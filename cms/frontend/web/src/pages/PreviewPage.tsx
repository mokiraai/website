import { useBlog, usePost } from "@api/mokira/v1/cms_rbt_react";
import { useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { Link } from "react-router-dom";
import remarkGfm from "remark-gfm";
import remarkSmartypants from "remark-smartypants";
import { Wordmark } from "../components/Wordmark";
import { formatDay, KINDS, type Status, statusOf } from "../format";
import { BLOG_ID } from "../ids";
import "../site-look.css";

const SITE_FONTS =
  "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap";

// What the strip above the preview says, by the post's status.
const STRIP: Record<Status, string> = {
  draft: "Preview · not published",
  changes: "Preview · these changes aren't published",
  live: "Preview · as published",
};

// A draft full-page, in the website's look, as the blog will show it once
// published. Opened from a post's page, in a tab of its own; it follows
// the draft as edits are saved.
// The shell renders it in place of the CMS, outside its routes, so it is
// given the address.
export function PreviewPage({ slug }: { slug: string }) {
  const blog = useBlog({ id: BLOG_ID });
  const found = blog.usePostDraft({ slug });

  // The site's fonts, while a preview is open.
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = SITE_FONTS;
    document.head.appendChild(link);
    const title = document.title;
    return () => {
      link.remove();
      document.title = title;
    };
  }, []);

  if (found.response === undefined) return <p className="calm">Loading the preview…</p>;
  if (!found.response.found) {
    return (
      <main className="page">
        <h1>No post here</h1>
        <p style={{ marginTop: "var(--space-md)" }}>
          No post has the address "{slug}". <Link to="/">Back to the posts</Link>
        </p>
      </main>
    );
  }
  return <Preview key={slug} slug={slug} />;
}

function Preview({ slug }: { slug: string }) {
  const post = usePost({ id: slug });
  const { response: draft } = post.useDraft();

  const title = draft?.text?.title ?? "";
  useEffect(() => {
    document.title = `Preview: ${title || slug} · Mokira`;
  }, [title, slug]);

  if (draft === undefined) return <p className="calm">Loading the preview…</p>;
  const text = draft.text ?? { title: "", summary: "", body: "", authorship: "", humanEdited: false, byline: "" };
  const day = draft.publishDate ? `${draft.publishDate}T12:00:00Z` : draft.firstPublishedAt;

  return (
    <div className="site-preview">
      <div className="sp-strip" role="status">
        <span>{STRIP[statusOf(draft)]}</span>
        <Link to={`/posts/${slug}`}>Back to the editor</Link>
      </div>
      <header className="hnav">
        <span className="hbrand">
          <Wordmark />
        </span>
        <nav className="hlinks" aria-label="Site, as the blog shows it">
          <span className="on">Blog</span>
          <span>About</span>
        </nav>
        <span className="hdl">Download ↓</span>
      </header>
      <main className="sp-main">
        <article className="bpost">
          <p className="kicker bback">
            <span>← Blog</span>
            {KINDS[draft.kind] && <span>· {KINDS[draft.kind]}</span>}
          </p>
          <header className="bpost-head">
            <h1>{text.title || "Untitled"}</h1>
            {text.summary && <p className="bpost-lede">{text.summary}</p>}
            <p className="bmeta">
              {text.byline && <span>{text.byline}</span>}
              <span>{formatDay(day) || "The day it's first published"}</span>
            </p>
          </header>
          <div className="bbody">
            {text.body ? <ReactMarkdown remarkPlugins={[remarkGfm, remarkSmartypants]}>{text.body}</ReactMarkdown> : <p>The body is empty.</p>}
          </div>
          <footer className="bpost-end">
            <span className="hlink">← All notes</span>
            <span className="hdl">See FML →</span>
          </footer>
        </article>
      </main>
    </div>
  );
}
