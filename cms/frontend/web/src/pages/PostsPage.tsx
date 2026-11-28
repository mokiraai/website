import { useBlog } from "@api/mokira/v1/cms_rbt_react";
import { useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { friendlyError } from "../errors";
import { formatDay, KINDS, statusOf, STATUS_WORDS, type Status } from "../format";
import { BLOG_ID } from "../ids";

type Post = {
  slug: string;
  kind: string;
  text?: { title: string };
  isPublished: boolean;
  draftChanged: boolean;
  ownerName: string;
  firstPublishedAt: string;
};

const COLUMNS: { status: Status; empty: string }[] = [
  { status: "draft", empty: "No drafts. Start a post, or drag a live post here to take it off the website." },
  { status: "changes", empty: "Nothing waiting: every live post reads as it does on the website." },
  { status: "live", empty: "Nothing on the blog yet. Drag a draft here to publish it." },
];

// The home page answers "what's waiting to go out?": how many posts are
// drafts, have changes not yet on the website, and are live, then a
// board of every post by where it is. Drag a tile onto Live to publish
// it, or onto Drafts to take it off the website; each tile's buttons do
// the same.
export function PostsPage() {
  const blog = useBlog({ id: BLOG_ID });
  const { response } = blog.usePosts({ limit: 100 });
  const [error, setError] = useState("");
  const [over, setOver] = useState<Status | null>(null);
  const [dragging, setDragging] = useState("");

  if (response === undefined) return <p className="calm">Loading the posts…</p>;
  const posts = response.posts as Post[];
  const byStatus: Record<Status, Post[]> = { draft: [], changes: [], live: [] };
  for (const post of posts) byStatus[statusOf(post)].push(post);

  async function publish(slug: string) {
    setError("");
    const { aborted } = await blog.publishPost({ slug });
    if (aborted !== undefined) setError(friendlyError(aborted));
  }

  async function unpublish(slug: string) {
    setError("");
    const { aborted } = await blog.unpublishPost({ slug });
    if (aborted !== undefined) setError(friendlyError(aborted));
  }

  // Dropping a post where it already is does nothing.
  async function drop(status: Status, slug: string) {
    const post = posts.find((p) => p.slug === slug);
    if (post === undefined || statusOf(post) === status) return;
    if (status === "live") await publish(slug);
    else if (status === "draft" && post.isPublished) await unpublish(slug);
    else if (status === "changes") setError("A post has changes waiting once you edit it; open it to edit.");
  }

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>Posts</h1>
          <p>What's waiting to go out, and what's on the blog.</p>
        </div>
        <Link to="/posts/new" className="button primary">
          New post
        </Link>
      </div>
      {error && (
        <div className="alert" role="alert">
          <span>{error}</span>
          <button type="button" aria-label="Dismiss" onClick={() => setError("")}>
            ✕
          </button>
        </div>
      )}
      <div className="figures">
        <div className="figure draft">
          <b>{byStatus.draft.length}</b>
          <span>{byStatus.draft.length === 1 ? "draft" : "drafts"}</span>
        </div>
        <div className="figure changes">
          <b>{byStatus.changes.length}</b>
          <span>with changes not published</span>
        </div>
        <div className="figure live">
          <b>{byStatus.live.length}</b>
          <span>live on the blog</span>
        </div>
      </div>
      <div className="board">
        {COLUMNS.map(({ status, empty }) => (
          <section
            key={status}
            aria-label={STATUS_WORDS[status] === "Draft" ? "Drafts" : STATUS_WORDS[status]}
            className={`column ${status}${over === status ? " over" : ""}`}
            onDragOver={(event: DragEvent) => {
              event.preventDefault();
              setOver(status);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(event: DragEvent) => {
              event.preventDefault();
              setOver(null);
              void drop(status, event.dataTransfer.getData("text/plain"));
            }}
          >
            <div className="column-head">
              <h2>
                <i aria-hidden="true" />
                {status === "draft" ? "Drafts" : STATUS_WORDS[status]}
              </h2>
              <span>{byStatus[status].length}</span>
            </div>
            {byStatus[status].length === 0 ? (
              <p className="empty">{empty}</p>
            ) : (
              <ul className="tiles">
                {byStatus[status].map((post) => {
                  const title = post.text?.title || post.slug;
                  return (
                    <li
                      key={post.slug}
                      aria-label={`Post: ${title}`}
                      className={`tile ${status}${dragging === post.slug ? " dragging" : ""}`}
                      draggable
                      onDragStart={(event: DragEvent) => {
                        event.dataTransfer.setData("text/plain", post.slug);
                        event.dataTransfer.effectAllowed = "move";
                        setDragging(post.slug);
                      }}
                      onDragEnd={() => setDragging("")}
                    >
                      <Link to={`/posts/${post.slug}`} className="tile-title">
                        {title}
                      </Link>
                      <p className="tile-meta">
                        {KINDS[post.kind] ?? post.kind}
                        {post.ownerName && ` · ${post.ownerName}`}
                        {post.firstPublishedAt && ` · ${formatDay(post.firstPublishedAt)}`}
                      </p>
                      <div className="tile-actions">
                        {status !== "live" && (
                          <button type="button" className="small" aria-label={`Publish ${title}`} onClick={() => void publish(post.slug)}>
                            {status === "changes" ? "Publish changes" : "Publish"}
                          </button>
                        )}
                        {post.isPublished && (
                          <button type="button" className="small" aria-label={`Unpublish ${title}`} onClick={() => void unpublish(post.slug)}>
                            Unpublish
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
