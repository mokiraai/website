# Mokira CMS

A Reboot web app (Python backend, React frontend) where the Mokira team
writes and publishes the blog of the website in this repository's root
(the Astro site). Publishing writes Markdown files to the website's
GitHub repository; Vercel rebuilds the blog from them. Borrowed from the
Reboot editor (`~/projects/one-offs/reboot-site`), cut down to the blog.

## Map

- `api/mokira/v1/cms.py`: the API. `Site` (the team), `User`, `Blog`
  (the desk every post goes through, with two `OrderedMap` indexes),
  `Post` (draft + published), `Website` (keeps the repository up to
  date), `PostHistory` and `Activity`.
- `backend/src/servicers/`: one servicer per type.
- `backend/src/setup_cms.py`: what every start creates; `main.py` calls
  it with the team from `EDITORS`, and the scenarios with Alice and Ben.
- `backend/src/export.py`: published posts as the website's files,
  matching `../src/content.config.ts`. Change both together.
- `backend/src/repository.py`, `website_github.py`: the GitHub side.
  Settings in `.env` (see `.env.example`).
- `backend/src/access.py`, `team.py`: who may do what, by verified
  address; the team is the `EDITORS` setting, never in code (the repo
  is public).
- `backend/src/dev_sign_in.py`: locally, the sign-in picker offers the
  `EDITORS` people.
- `frontend/web/src/`: the web app. `tokens.css` holds every colour,
  size and font; pages use only those. Pages: `PostsPage` (the board),
  `NewPostPage`, `PostPage` (the editor), `ActivityPage`, `WebsitePage`.
- `tests/*.feature`: the specification; `web_test.py` runs them,
  `website_test.py` runs `publishing_to_the_site.feature` against
  `fake_github.py`.

## Commands

```bash
uv sync
uv run rbt generate                 # after changing the API
uv run mypy backend/ tests/
uv run pytest --recording-slowmo=0 --recording-dwell=0   # while building
uv run pytest                       # last run before handing off: paced recordings
cd frontend && npm install && npm run build
```

Run the app with the Reboot plugin's `run` skill (`rbt dev run` plus
`npm run dev` in `frontend/`), at https://mokira-cms.localhost.

## Rules

- Every behaviour change starts in a `.feature` file, tagged `@wip`
  until the team agrees it is done.
- Every API property has a `description=`; every servicer method has a
  real authorizer rule (no `allow()`).
- Changes to a post and to the blog's list happen in one transaction
  (`Blog.publish_post`, `Blog.unpublish_post`), so the list never
  disagrees with the posts.
- The website update owns only `src/content/blog/*.md` on its branch;
  never write anything else in the repository.
- Never read generated code (`backend/api/`, `frontend/api/`).
