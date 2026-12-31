import { useActivity, useBlog, usePost, useSite, useWebsite } from "@api/mokira/v1/cms_rbt_react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { History } from "../components/History";
import { Markdown } from "../components/Markdown";
import { friendlyError } from "../errors";
import { AUTHORSHIP, formatDay, KINDS, statusOf, STATUS_WORDS } from "../format";
import { ACTIVITY_ID, BLOG_ID, SITE_ID, TEAM_AUTHOR, STAGING_ID, WEBSITE_ID } from "../ids";

type Text = { title: string; summary: string; body: string; authorship: string; humanEdited: boolean; byline: string };

const EMPTY: Text = { title: "", summary: "", body: "", authorship: "", humanEdited: false, byline: "" };

// The Author menu's choice for a name typed in a box of its own.
const GUEST = "guest";

// A post's own page: found by its address first, so an address no post
// has says so rather than failing.
export function PostPage() {
  const { slug = "" } = useParams();
  const blog = useBlog({ id: BLOG_ID });
  const found = blog.usePostDraft({ slug });
  if (found.response === undefined) return <p className="calm">Loading the post…</p>;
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
  return <Editor key={slug} slug={slug} />;
}

// The editor: the words and labels on the left, saved as you leave each
// field; the post as the blog will show it on the right; the actions
// and the history below.
function Editor({ slug }: { slug: string }) {
  const post = usePost({ id: slug });
  const blog = useBlog({ id: BLOG_ID });
  const site = useSite({ id: SITE_ID });
  const activity = useActivity({ id: ACTIVITY_ID });
  const website = useWebsite({ id: WEBSITE_ID });
  const { response: draft } = post.useDraft();
  const { response: websiteStatus } = website.useStatus();
  const staging = useWebsite({ id: STAGING_ID });
  const { response: stagingStatus } = staging.useStatus();
  const team = site.useTeam();
  const history = activity.useHistory({ subject: `post-${slug}` });
  const [text, setText] = useState<Text | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  // Deleting asks first, in the page: the editor confirms or cancels.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Guest… once chosen stays chosen, even while the name typed in its box
  // happens to match someone on the team.
  const [guestChosen, setGuestChosen] = useState(false);
  const navigate = useNavigate();
  // The save on its way, so publishing waits for it: a quick click on
  // Publish must publish what was just typed or ticked.
  const pending = useRef<Promise<unknown>>(Promise.resolve());

  // The form starts from the draft as it is when the page opens.
  useEffect(() => {
    if (draft !== undefined && text === null) setText({ ...EMPTY, ...(draft.text ?? {}) });
  }, [draft, text]);

  if (draft === undefined || text === null) return <p className="calm">Loading the post…</p>;
  const status = statusOf(draft);
  // Where the post is on each site, while it's there and the CMS knows
  // the site's address. A new post is on the live website once it's sent.
  const postUrl = (site: string | undefined) => (site ? `${site.replace(/\/+$/, "")}/blog/${slug}/` : "");
  const waiting = websiteStatus?.waiting.find((change) => change.slug === slug)?.change;
  const connected = (websiteStatus?.publishedDigest ?? "") !== "";
  const leftAlone = websiteStatus?.leftAlone.some((file) => file.slug === slug) ?? false;
  const stagingUrl = draft.isPublished && (stagingStatus?.repository || stagingStatus?.folder) ? postUrl(stagingStatus.siteUrl) : "";
  const liveUrl = draft.isPublished && connected && waiting !== "new" ? postUrl(websiteStatus?.siteUrl) : "";
  // A post that only moves in the list reads the same live.
  const publishedWords = !connected
    ? stagingStatus?.repository || stagingStatus?.folder
      ? "Published · on staging"
      : "Published · no website connected"
    : waiting !== undefined && waiting !== "moved"
      ? "Published · waiting to go live"
      : leftAlone
        ? "Published · the live file was changed outside the CMS"
        : "Published · on the live site";

  async function save(next: Text) {
    setText(next);
    const saving = post.edit({ text: next });
    pending.current = pending.current.then(() => saving);
    const { aborted } = await saving;
    if (aborted !== undefined) setError(friendlyError(aborted));
    else {
      setError("");
      setSaved("Saved");
    }
  }

  async function act(run: () => Promise<{ aborted?: { error: { type: string } & Record<string, unknown>; message: string } | undefined }>) {
    setError("");
    await pending.current;
    const { aborted } = await run();
    if (aborted !== undefined) setError(friendlyError(aborted));
  }

  async function deletePost() {
    setError("");
    await pending.current;
    const { aborted } = await blog.deletePost({ slug });
    if (aborted !== undefined) {
      setConfirmingDelete(false);
      setError(friendlyError(aborted));
    } else navigate("/");
  }

  // The author as the menu shows it: someone on the team, Mokira Team,
  // or a guest, whose name is in the box beside it.
  const teamNames = (team.response?.team ?? []).map((member) => member.name);
  // Until the team loads, no one is taken for a guest.
  const named = team.response === undefined || teamNames.includes(text.byline) || text.byline === TEAM_AUTHOR;
  const authorChoice = guestChosen || !named ? GUEST : text.byline;

  const field = (name: keyof Text) => ({
    value: String(text[name]),
    onChange: (e: { target: { value: string } }) => {
      setSaved("");
      setText({ ...text, [name]: e.target.value });
    },
    onBlur: () => {
      if (draft.text === undefined || draft.text[name] !== text[name]) void save(text);
    },
  });

  return (
    <main className="page">
      <div className="statusbar">
        <div>
          <Link to="/">← Posts</Link>
          <h1 style={{ marginTop: "var(--space-sm)" }}>{text.title || slug}</h1>
        </div>
        <div className="actions">
          <span className={`pill ${status}`}>
            {status === "draft" ? (draft.firstPublishedAt ? "Unpublished" : "Not published yet") : status === "live" ? publishedWords : STATUS_WORDS[status]}
          </span>
          {saved && <span className="hint">{saved}</span>}
          <Link className="button" to={`/posts/${slug}/preview`} target="_blank" rel="noopener">
            Preview <span aria-hidden="true">↗</span>
          </Link>
          {stagingUrl && (
            <a className="button" href={stagingUrl} target="_blank" rel="noopener">
              View on staging <span aria-hidden="true">↗</span>
            </a>
          )}
          {liveUrl && (
            <a className="button" href={liveUrl} target="_blank" rel="noopener">
              View on the website <span aria-hidden="true">↗</span>
            </a>
          )}
          {status !== "live" && (
            <button type="button" className="primary" onClick={() => void act(() => blog.publishPost({ slug }))}>
              {status === "changes" ? "Publish changes" : "Publish"}
            </button>
          )}
          {status === "changes" && (
            <button type="button" onClick={() => void act(() => post.discardDraft()).then(() => setText(null))}>
              Discard draft
            </button>
          )}
          {draft.isPublished && (
            <button type="button" className="danger" onClick={() => void act(() => blog.unpublishPost({ slug }))}>
              Unpublish
            </button>
          )}
          {!draft.isPublished && !confirmingDelete && (
            <button type="button" className="danger" onClick={() => setConfirmingDelete(true)}>
              Delete post
            </button>
          )}
        </div>
      </div>
      {confirmingDelete && (
        <div className="alert confirm" role="alertdialog" aria-labelledby="delete-question" aria-describedby="delete-warning">
          <span>
            <strong id="delete-question">Delete "{text.title || slug}"?</strong>{" "}
            <span id="delete-warning">Its draft and its history go with it, and its address is free for a new post. This can't be undone.</span>
          </span>
          <span className="actions">
            <button type="button" className="danger" onClick={() => void deletePost()}>
              Delete for good
            </button>
            <button type="button" onClick={() => setConfirmingDelete(false)}>
              Cancel
            </button>
          </span>
        </div>
      )}
      {error && (
        <div className="alert" role="alert">
          <span>{error}</span>
          <button type="button" aria-label="Dismiss" onClick={() => setError("")}>
            ✕
          </button>
        </div>
      )}
      <div className="editor">
        <section className="panel form" aria-label="Draft">
          <div className="field">
            <label htmlFor="title">Title</label>
            <input id="title" type="text" {...field("title")} />
          </div>
          <div className="field">
            <label htmlFor="summary">Summary</label>
            <input id="summary" type="text" {...field("summary")} />
            <span className="hint">One sentence, shown on the blog's list and in link previews.</span>
          </div>
          <div className="field">
            <label htmlFor="body">Body</label>
            <textarea id="body" rows={18} {...field("body")} />
            <span className="hint">Markdown: ## for headings, - for lists, ``` for code.</span>
          </div>
          <div className="row2">
            <div className="field">
              <label htmlFor="authorship">Authorship</label>
              <select
                id="authorship"
                value={text.authorship}
                onChange={(e) => void save({ ...text, authorship: e.target.value })}
              >
                <option value="">Choose…</option>
                {Object.entries(AUTHORSHIP).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <span className="hint">Not shown on the blog.</span>
            </div>
            <div className="field">
              <label htmlFor="author">Author</label>
              <select
                id="author"
                value={authorChoice}
                onChange={(e) => {
                  const choice = e.target.value;
                  setGuestChosen(choice === GUEST);
                  // A guest starts with an empty name, typed in the box.
                  void save({ ...text, byline: choice === GUEST ? "" : choice });
                }}
              >
                {teamNames.map((member) => (
                  <option key={member} value={member}>
                    {member}
                  </option>
                ))}
                <option value={TEAM_AUTHOR}>{TEAM_AUTHOR}</option>
                <option value={GUEST}>Guest…</option>
              </select>
              <span className="hint">Shown on the blog.</span>
            </div>
          </div>
          {authorChoice === GUEST && (
            <div className="field">
              <label htmlFor="guest-name">Guest name</label>
              <input id="guest-name" type="text" {...field("byline")} />
            </div>
          )}
          <div className="field">
            <label className="check" htmlFor="human-edited">
              <input
                id="human-edited"
                type="checkbox"
                checked={text.humanEdited}
                onChange={(e) => void save({ ...text, humanEdited: e.target.checked })}
              />
              A person edited this post
              {draft.humanEditedBy && <span className="hint">· confirmed by {draft.humanEditedBy}</span>}
            </label>
            <span className="hint">Not shown on the blog.</span>
          </div>
          <div className="row2">
            <div className="field">
              <label htmlFor="publish-date">Publish date</label>
              <input
                id="publish-date"
                type="date"
                value={draft.publishDate || (draft.firstPublishedAt ? draft.firstPublishedAt.slice(0, 10) : "")}
                onChange={(e) => {
                  const date = e.target.value;
                  if (date) void act(() => post.setPublishDate({ date }));
                }}
              />
              <span className="hint">
                {draft.publishDate
                  ? "The new day reaches the blog when you publish."
                  : draft.firstPublishedAt
                    ? `On the blog as ${formatDay(draft.firstPublishedAt)}.`
                    : "The day you first publish, unless you choose one."}
              </span>
            </div>
            <div className="field">
              <label>Kind</label>
              <p style={{ padding: "var(--space-sm) 0" }}>{KINDS[draft.kind] ?? draft.kind}</p>
            </div>
          </div>
          <div className="field">
            <label htmlFor="owner">Owner</label>
            <select
              id="owner"
              value={draft.ownerEmail}
              onChange={(e) => {
                // Read now: by the time a pending save is done, React has
                // put the menu back to the current owner.
                const email = e.target.value;
                void act(() => blog.assignOwner({ slug, email }));
              }}
            >
              {draft.ownerEmail === "" && <option value="">Choose…</option>}
              {(team.response?.team ?? []).map((member) => (
                <option key={member.email} value={member.email}>
                  {member.name}
                </option>
              ))}
            </select>
            <span className="hint">Who's responsible for it. Not shown on the blog.</span>
          </div>
        </section>
        <section className="panel preview" aria-label="Preview">
          <p className="preview-label">As the blog will show it</p>
          <h1>{text.title || "Untitled"}</h1>
          {text.summary && <p className="lede">{text.summary}</p>}
          <p className="byline">
            {text.byline && <span>{text.byline}</span>}
            <span>{formatDay(draft.publishDate ? `${draft.publishDate}T12:00:00Z` : draft.firstPublishedAt) || "Not dated yet"}</span>
          </p>
          {text.body ? <Markdown source={text.body} /> : <p className="hint">The body is empty.</p>}
        </section>
      </div>
      <section className="panel" aria-label="History" style={{ marginTop: "var(--space-lg)" }}>
        <h2 style={{ marginBottom: "var(--space-md)" }}>History</h2>
        <History entries={history.response?.entries ?? []} />
      </section>
    </main>
  );
}
