import { useBlog } from "@api/mokira/v1/cms_rbt_react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { friendlyError } from "../errors";
import { slugFrom } from "../format";
import { BLOG_ID } from "../ids";

// Starting a post: its title, its address on the blog (made from the
// title until it's edited) and its kind. Everything else is written on
// the post's own page.
export function NewPostPage() {
  const blog = useBlog({ id: BLOG_ID });
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [kind, setKind] = useState("how_to");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const address = slugEdited ? slug : slugFrom(title);

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { aborted } = await blog.newPost({ slug: address, kind, text: { title } });
    setBusy(false);
    if (aborted !== undefined) {
      setError(friendlyError(aborted));
      return;
    }
    navigate(`/posts/${address}`);
  }

  return (
    <main className="page" style={{ maxWidth: "720px" }}>
      <div className="page-head">
        <div>
          <h1>New post</h1>
          <p>Give it a title and an address; you'll write it on the next page.</p>
        </div>
      </div>
      {error && (
        <div className="alert" role="alert">
          <span>{error}</span>
        </div>
      )}
      <form className="panel form" onSubmit={create}>
        <div className="field">
          <label htmlFor="title">Title</label>
          <input id="title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
        </div>
        <div className="field">
          <label htmlFor="address">Address</label>
          <input
            id="address"
            type="text"
            value={address}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(e.target.value);
            }}
            required
          />
          <span className="hint">On the blog at /blog/{address || "…"}/</span>
        </div>
        <div className="field">
          <label htmlFor="kind">Kind</label>
          <select id="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="how_to">How-to</option>
            <option value="perspective">Perspective</option>
          </select>
        </div>
        <div className="actions">
          <button type="submit" className="primary" disabled={busy || title.trim() === "" || address === ""}>
            Create draft
          </button>
          <Link to="/" className="button">
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}
