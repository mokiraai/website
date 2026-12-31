import { useWebsite, type UseWebsiteApi } from "@api/mokira/v1/cms_rbt_react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { friendlyError } from "../errors";
import { formatWhen } from "../format";
import { STAGING_ID, WEBSITE_ID } from "../ids";

type Site = UseWebsiteApi;
type Status = NonNullable<ReturnType<Site["useStatus"]>["response"]>;
type Aborted = { error: { type: string } & Record<string, unknown>; message: string };
type Act = (run: () => Promise<{ aborted?: Aborted | undefined }>) => Promise<void>;

// A site on GitHub has a repository; staging on this computer, a folder.
const isSetUp = (status: Status) => status.repository !== "" || status.folder !== "";

// What sending live does to a post, in words.
const CHANGE_WORDS: Record<string, string> = {
  new: "New",
  changed: "Changed",
  moved: "New place in the list",
  removed: "Coming off the website",
};

// The two sites the CMS keeps up to date: staging, which takes every
// publish by itself, and the live website, which an editor sends to.
export function WebsitePage() {
  const website = useWebsite({ id: WEBSITE_ID });
  const staging = useWebsite({ id: STAGING_ID });
  const { response: live } = website.useStatus();
  const { response: staged } = staging.useStatus();
  const [error, setError] = useState("");
  if (live === undefined || staged === undefined) return <p className="calm">Loading…</p>;

  const act: Act = async (run) => {
    setError("");
    const { aborted } = await run();
    if (aborted !== undefined) setError(friendlyError(aborted));
  };

  const hasStaging = isSetUp(staged);
  const busy = live.syncing || staged.syncing;

  return (
    <main className="page" style={{ maxWidth: "900px" }}>
      <div className="page-head">
        <div>
          <h1>Website</h1>
          <p>
            {hasStaging && !isSetUp(live)
              ? "Each publish is on staging within seconds. No live website is connected, so nothing goes public from here."
              : hasStaging
              ? "Each publish is on staging within seconds. The live website changes when you send it live."
              : "Publishing gets a post ready. The live website changes when you send it live."}
          </p>
        </div>
      </div>
      {error && (
        <div className="alert" role="alert">
          <span>{error}</span>
        </div>
      )}
      <section className="panel site-panel" aria-label="Waiting to go live">
        <div className="panel-head">
          <h2>Waiting to go live</h2>
          <button
            type="button"
            className="primary"
            disabled={live.waiting.length === 0 || busy || (hasStaging && staged.failed)}
            onClick={() => void act(() => website.sendLive({ digest: live.publishedDigest }))}
          >
            Send live
          </button>
        </div>
        {live.waiting.length === 0 ? (
          <p className="hint">{isSetUp(live) ? "Nothing is waiting." : "Connect the live website to send it posts from here."}</p>
        ) : (
          <>
            <p className="hint">
              {hasStaging ? "Read these on staging first. " : ""}They all go live together, and Vercel rebuilds the site in about a
              minute.
            </p>
            <ul className="waiting" aria-label="Posts waiting">
              {live.waiting.map((post) => (
                <li key={post.slug}>
                  <Link to={`/posts/${post.slug}`}>{post.title || post.slug}</Link>
                  <span className="hint">{CHANGE_WORDS[post.change] ?? post.change}</span>
                </li>
              ))}
            </ul>
            {hasStaging && staged.failed && <p className="notice">Staging's last update failed, so nothing can go live yet.</p>}
          </>
        )}
      </section>
      <SitePanel name="Staging" site={staging} status={staged} act={act} />
      <SitePanel name="Live website" site={website} status={live} act={act} />
    </main>
  );
}

// One site: how its last update went, where it's built from, and the
// posts there that aren't the CMS's to change.
function SitePanel({ name, site, status, act }: { name: string; site: Site; status: Status; act: Act }) {
  const isStaging = name === "Staging";
  const prefix = isStaging ? "STAGING" : "SITE";
  return (
    <section className="panel site-panel" aria-label={name}>
      <div className="panel-head">
        <h2>{name}</h2>
        {isSetUp(status) && (isStaging || (status.failed && status.publishedDigest === "")) && (
          <button type="button" disabled={status.syncing} onClick={() => void act(() => site.updateNow())}>
            {isStaging ? "Update staging now" : "Try again"}
          </button>
        )}
      </div>
      <p role="status" className={status.failed ? "alert" : ""}>
        {!isSetUp(status)
          ? isStaging
            ? "No staging site is connected yet."
            : "No website is connected yet."
          : status.message || "Waiting for the first update."}
      </p>
      {status.leftAlone.length > 0 && (
        <ul className="waiting" aria-label={`Left alone on ${isStaging ? "staging" : "the live website"}`}>
          {status.leftAlone.map((file) => (
            <li key={file.path}>
              <span>
                <code>{file.slug}</code>
                <span className="hint"> {leftAloneWords(file.reason, isStaging)}</span>
              </span>
              {(file.reason === "changed" || file.reason === "missing") && (
                <button
                  type="button"
                  disabled={status.syncing}
                  aria-label={`Use the CMS's version of ${file.slug}`}
                  onClick={() => void act(() => site.replaceFile({ path: file.path, sha: file.sha }))}
                >
                  Use the CMS's version
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!isSetUp(status) ? (
        <div className="notice">
          To connect {isStaging ? "staging" : "the website"}, set {isStaging && <><code>STAGING_FOLDER</code>, or </>} <code>{prefix}_REPOSITORY</code>, <code>{prefix}_BRANCH</code> and a
          GitHub token that can write to it in the CMS's <code>.env</code>.
        </div>
      ) : (
        <dl className="facts">
          {status.folder ? (
            <>
              <dt>Folder</dt>
              <dd>{status.folder}</dd>
            </>
          ) : (
            <>
              <dt>Repository</dt>
              <dd>
                <a href={`https://github.com/${status.repository}`} target="_blank" rel="noopener">{status.repository}</a>
              </dd>
              <dt>Branch</dt>
              <dd>{status.branch}</dd>
            </>
          )}
          <dt>Last change</dt>
          <dd>
            {status.lastCommitUrl ? (
              <a href={status.lastCommitUrl} target="_blank" rel="noopener">{formatWhen(status.lastSyncedAt) || "View on GitHub"}</a>
            ) : (
              formatWhen(status.lastSyncedAt) || "None yet"
            )}
          </dd>
          {status.siteUrl && (
            <>
              <dt>Address</dt>
              <dd>
                <a href={status.siteUrl} target="_blank" rel="noopener">{status.siteUrl}</a>
              </dd>
            </>
          )}
        </dl>
      )}
    </section>
  );
}

function leftAloneWords(reason: string, isStaging: boolean): string {
  switch (reason) {
    case "changed":
      return "was changed outside the CMS, so that version stays.";
    case "missing":
      return "was taken out outside the CMS, so it stays out.";
    case "staging":
      return "wasn't sent: staging has someone's own version, so nobody has read this one there.";
    default:
      return `isn't in the CMS. It stays on ${isStaging ? "staging" : "the website"} as it is.`;
  }
}
