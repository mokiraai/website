import { useActivity } from "@api/mokira/v1/cms_rbt_react";
import { History } from "../components/History";
import { ACTIVITY_ID } from "../ids";

// Every change across the blog, newest first.
export function ActivityPage() {
  const activity = useActivity({ id: ACTIVITY_ID });
  const { response } = activity.useRecent({ limit: 100 });
  return (
    <main className="page" style={{ maxWidth: "900px" }}>
      <div className="page-head">
        <div>
          <h1>Activity</h1>
          <p>Every change to the blog, who made it and when. A sitting of edits to one post is one entry.</p>
        </div>
      </div>
      <section className="panel" aria-label="Activity">
        {response === undefined ? <p className="hint">Loading…</p> : <History entries={response.entries} linked />}
      </section>
    </main>
  );
}
