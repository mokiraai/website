import { useWebsite } from "@api/mokira/v1/cms_rbt_react";
import { useState } from "react";
import { friendlyError } from "../errors";
import { formatWhen } from "../format";
import { WEBSITE_ID } from "../ids";

// How the website was last updated with what's published here, and a
// way to update it now.
export function WebsitePage() {
  const website = useWebsite({ id: WEBSITE_ID });
  const { response } = website.useStatus();
  const [error, setError] = useState("");
  if (response === undefined) return <p className="calm">Loading…</p>;

  async function updateNow() {
    setError("");
    const { aborted } = await website.updateNow();
    if (aborted !== undefined) setError(friendlyError(aborted));
  }

  return (
    <main className="page" style={{ maxWidth: "900px" }}>
      <div className="page-head">
        <div>
          <h1>Website</h1>
          <p>
            Within seconds of each publish, the CMS writes every published post to the website's
            repository, and Vercel rebuilds the blog.
          </p>
        </div>
        <button type="button" className="primary" disabled={response.syncing} onClick={() => void updateNow()}>
          Update the website now
        </button>
      </div>
      {error && (
        <div className="alert" role="alert">
          <span>{error}</span>
        </div>
      )}
      <section className="panel" aria-label="Last update">
        <h2>Last update</h2>
        <p role="status" style={{ marginTop: "var(--space-sm)" }} className={response.failed ? "alert" : ""}>
          {response.message || (response.repository ? "Waiting for the first update." : "No website is connected yet.")}
        </p>
        <dl className="facts">
          <dt>Repository</dt>
          <dd>{response.repository ? <a href={`https://github.com/${response.repository}`} target="_blank" rel="noopener">{response.repository}</a> : "Not set"}</dd>
          <dt>Branch</dt>
          <dd>{response.branch}</dd>
          <dt>Folder</dt>
          <dd>
            <code>src/content/blog/</code>
          </dd>
          <dt>Last change</dt>
          <dd>
            {response.lastCommitUrl ? (
              <a href={response.lastCommitUrl} target="_blank" rel="noopener">{formatWhen(response.lastSyncedAt) || "View on GitHub"}</a>
            ) : (
              "None yet"
            )}
          </dd>
          {response.siteUrl && (
            <>
              <dt>The blog</dt>
              <dd>
                <a href={response.siteUrl} target="_blank" rel="noopener">{response.siteUrl}</a>
              </dd>
            </>
          )}
        </dl>
        {response.repository === "" && (
          <div className="notice">
            To connect the website, set <code>SITE_REPOSITORY</code>, <code>SITE_BRANCH</code> and a{" "}
            <code>GITHUB_TOKEN</code> that can write to it in the CMS's <code>.env</code>.
          </div>
        )}
      </section>
    </main>
  );
}
