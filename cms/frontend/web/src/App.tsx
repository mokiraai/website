import { useBlog, useSite, useUser, useWebsite } from "@api/mokira/v1/cms_rbt_react";
import { useSignIn, useSignOut } from "@reboot-dev/reboot-react";
import { NavLink, Route, Routes, useMatch } from "react-router-dom";
import { Wordmark } from "./components/Wordmark";
import { BLOG_ID, SITE_ID, STAGING_ID, WEBSITE_ID } from "./ids";
import { ActivityPage } from "./pages/ActivityPage";
import { NewPostPage } from "./pages/NewPostPage";
import { PostPage } from "./pages/PostPage";
import { PostsPage } from "./pages/PostsPage";
import { PreviewPage } from "./pages/PreviewPage";
import { WebsitePage } from "./pages/WebsitePage";

// The root gates on sign-in before it renders the shell, so a
// signed-in browser never flashes the sign-in screen.
export default function App() {
  const { user, isLoading } = useUser();
  const signIn = useSignIn();
  if (isLoading) return <p className="calm">Opening Mokira CMS…</p>;
  if (user === undefined) {
    return (
      <main className="gate">
        <div className="gate-card">
          <div className="brand-mark">
            <Wordmark />
          </div>
          <h1>Mokira CMS</h1>
          <p>Write and publish the Mokira blog. For the Mokira team.</p>
          <button type="button" className="primary" onClick={() => signIn()}>
            Sign in
          </button>
        </div>
      </main>
    );
  }
  return <TeamGate />;
}

// Signed in, but only the team gets the CMS. The backend refuses the
// rest regardless.
function TeamGate() {
  const site = useSite({ id: SITE_ID });
  const role = site.useMyRole();
  const signOut = useSignOut();
  if (role.response === undefined) return <p className="calm">Opening Mokira CMS…</p>;
  if (role.response.role !== "editor") {
    return (
      <main className="gate">
        <div className="gate-card">
          <h1>Mokira team only</h1>
          <p>
            You're signed in, but the CMS is for the Mokira team. To be added, ask for your
            address to go on the team (the CMS's <code>EDITORS</code> setting).
          </p>
          <button type="button" onClick={() => signOut()}>
            Sign out
          </button>
        </div>
      </main>
    );
  }
  return <Shell name={role.response.name} />;
}

function Shell({ name }: { name: string }) {
  // A preview is the website's page, not the CMS's: no masthead.
  const previewing = useMatch("/posts/:slug/preview");
  if (previewing) return <PreviewPage slug={previewing.params.slug ?? ""} />;
  return (
    <>
      <Masthead name={name} />
      <Routes>
        <Route path="/" element={<PostsPage />} />
        <Route path="/posts/new" element={<NewPostPage />} />
        <Route path="/posts/:slug" element={<PostPage />} />
        <Route path="/activity" element={<ActivityPage />} />
        <Route path="/website" element={<WebsitePage />} />
        <Route path="*" element={<p className="calm">There's nothing at this address.</p>} />
      </Routes>
    </>
  );
}

function Masthead({ name }: { name: string }) {
  const signOut = useSignOut();
  const blog = useBlog({ id: BLOG_ID });
  const live = blog.usePublishedPosts({ limit: 100 });
  const count = live.response?.posts.length;
  return (
    <header className="masthead">
      <div className="masthead-inner">
        <NavLink to="/" className="brand" aria-label="Mokira CMS home">
          <Wordmark />
          <span>
            <b>CMS</b>
            <small>
              Blog
              {count !== undefined && ` · ${count === 100 ? "100+" : count} ${count === 1 ? "post" : "posts"} published`}
            </small>
          </span>
        </NavLink>
        <nav className="mainnav" aria-label="CMS">
          <NavLink to="/" end>
            Posts
          </NavLink>
          <NavLink to="/activity">Activity</NavLink>
          <NavLink to="/website">Website</NavLink>
        </nav>
        <div className="masthead-right">
          <WebsiteState />
          <span className="who">
            <span>{name}</span>
            <button type="button" className="small" onClick={() => signOut()}>
              Sign out
            </button>
          </span>
        </div>
      </div>
    </header>
  );
}

// The working context every page shares: whether anything published is
// still waiting to go live, or an update is under way or failed.
function WebsiteState() {
  const website = useWebsite({ id: WEBSITE_ID });
  const staging = useWebsite({ id: STAGING_ID });
  const { response: live } = website.useStatus();
  const { response: staged } = staging.useStatus();
  if (live === undefined || staged === undefined) return null;
  const [kind, words] =
    live.repository === "" && staged.repository === "" && staged.folder === ""
      ? ["off", "Website not connected"]
      : live.syncing
        ? ["busy", "Updating the website…"]
        : staged.syncing
          ? ["busy", "Updating staging…"]
          : live.failed
            ? ["failed", "Website update failed"]
            : staged.failed
              ? ["failed", "Staging update failed"]
              : live.repository === ""
                ? ["", "Staging up to date"]
              : live.waiting.length > 0
                ? ["busy", `${live.waiting.length} waiting to go live`]
                : ["", "Website up to date"];
  return (
    <NavLink to="/website" className={`site-state ${kind}`}>
      <span className="dot" aria-hidden="true" />
      {words}
    </NavLink>
  );
}
