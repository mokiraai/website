import { Link } from "react-router-dom";
import { formatWhen } from "../format";

type Entry = { at: string; who: string; action: string; detail: string; title: string; subject: string; logKey: string };

// Changes, newest first: when, who did what, and what it changed.
export function History({ entries, linked }: { entries: Entry[]; linked?: boolean }) {
  if (entries.length === 0) return <p className="empty">Nothing has happened yet.</p>;
  return (
    <ol className="timeline" aria-label="Changes">
      {entries.map((entry, index) => {
        const slug = entry.subject.startsWith("post-") ? entry.subject.slice(5) : "";
        return (
          <li key={entry.logKey || `${entry.at}-${index}`} aria-label={`${entry.who} ${entry.action} ${entry.title}`}>
            <time dateTime={entry.at}>{formatWhen(entry.at)}</time>
            <div className="what">
              <b>{entry.who}</b> {entry.action}
              {linked && entry.title && (
                <>
                  {" "}
                  {slug ? <Link to={`/posts/${slug}`}>{entry.title}</Link> : entry.title}
                </>
              )}
              {entry.detail && <div className="detail">{entry.detail}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
