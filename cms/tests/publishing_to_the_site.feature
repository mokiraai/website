Feature: Sending the blog live updates the website
  When an editor sends the blog live, the CMS writes every published
  post as a Markdown file in the website's repository on GitHub, under
  `src/content/blog/`, straight onto the branch the website is built
  from, so Vercel rebuilds the blog. A published post's file is written,
  a post no longer published has its file taken out, and nothing else in
  the repository is touched. The update carries on after the click that
  started it, and an editor can see how the last one went.

  A CMS that has never updated the website first takes in the posts the
  website already has, so it has them to edit.

  These scenarios have no staging site; `staging.feature` has one.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "carlos" signs in as "carlos@example.com"
    And "anonymous" is an unauthenticated user

  @wip
  Rule: A new CMS first takes in the posts the website already has
    Before it writes anything, a CMS that has never updated the website
    reads every post file in the blog folder and makes each a live post,
    with its words, labels, byline and dates, owned by the team member
    the byline names. The website keeps its files as they were.
    It does this once.

    Scenario: The first check takes in the website's posts and leaves them there
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Took in 1 post from the website."` within 15 seconds
      And as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `1` and `posts[0].slug="sample-post"` and `posts[0].title="A sample post"` and `posts[0].owner_name="Alice"` and `posts[0].published_at="2026-11-01T09:00:00-06:00"`
      And the website still has "src/content/blog/sample-post.md"
      And the website still has "src/pages/index.astro"
      And the website has had 0 commits from the CMS

    Scenario: A taken-in post is edited and published like any other
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Took in 1 post from the website."` within 15 seconds
      When "alice" does an `edit` with `text={title: "A better title", summary: "Still a sample.", body: "## Better\n\nHello.", authorship: "human", byline: "Alice"}` on `Post` of "sample-post"
      And "alice" does a `publish_post` with `slug="sample-post"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `1` within 15 seconds
      When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
      And "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 changed file written."` within 15 seconds
      And the website has "src/content/blog/sample-post.md" with "title: \"A better title\""
      And the website has "src/content/blog/sample-post.md" with "published_at: \"2026-11-01T09:00:00-06:00\""
      And the website has "src/content/blog/sample-post.md" with "author: \"Alice\""

    @unreadable_post
    Scenario: A post file the CMS can't read stops it before it writes anything
      Then as "alice", `status` on the `Website` for "site" eventually has `failed=true` within 15 seconds
      And as "alice", `status` on the `Website` for "site" has `message` containing `"src/content/blog/broken.md"`
      And the website still has "src/content/blog/broken.md"
      And the website still has "src/content/blog/sample-post.md"
      And the website has had 0 commits from the CMS

    @draft_post
    Scenario: A post marked draft on the website isn't taken in, so it can't be published by accident
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Took in 1 post from the website."` within 15 seconds
      And as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `1` and `posts[0].slug="sample-post"`
      And the website still has "src/content/blog/not-ready.md"

    @team_post
    Scenario: A post bylined to Mokira Team keeps its author, and has no owner yet
      Then as "alice", `draft` on the `Post` for "team-post" eventually has `text.byline="Mokira Team"` and `owner_name=""` within 15 seconds
      And as "alice", `draft` on the `Post` for "sample-post" has `text.byline="Alice"` and `owner_name="Alice"`

  @wip
  Rule: Sending live puts every published post on the website, and no draft
    The blog folder gets one file per published post, in the format the
    website reads, and only the files that changed are written.

    Scenario: A published post is sent live
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Took in 1 post from the website."` within 15 seconds
      When "alice" does a `new_post` with `slug="running-a-model-on-your-mac"` and `kind="how_to"` and `text={title: "Running a model: on your Mac", summary: "Two clicks.", body: "## Start\n\nHello.", authorship: "human", human_edited: true}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="running-a-model-on-your-mac"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `2` within 15 seconds
      When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
      And "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 2 changed files written."` within 15 seconds
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "title: \"Running a model: on your Mac\""
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "author: \"Alice\""
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "kind: \"how_to\""
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "order: 1"
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "human_edited: true"
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "## Start"
      And as "alice", `status` on the `Website` for "site" has `last_commit_url` containing `"https://github.com/mokiraai/website/commit/"`

    Scenario: A draft nobody has published stays off the website
      Given "alice" does a `new_post` with `slug="not-yet"` and `kind="how_to"` and `text={title: "Not yet", authorship: "human"}` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Took in 1 post from the website."` within 15 seconds
      And the website has no "src/content/blog/not-yet.md"

    Scenario: Unpublishing a post takes its file out
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Took in 1 post from the website."` within 15 seconds
      When "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `2` within 15 seconds
      When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
      And "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 2 changed files written."` within 15 seconds
      And the website has "src/content/blog/hello.md" with "title: \"Hello\""
      When "alice" does an `unpublish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `2` within 15 seconds
      When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen again>
      And "alice" does a `send_live` with `digest=<seen again>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 changed file written and 1 file taken out."` within 15 seconds
      And the website has no "src/content/blog/hello.md"

  @wip
  Rule: Only an editor sees how the website was updated, or updates it

    Scenario: Someone not on the team, or signed out, can't update the website or see it
      When "anonymous" attempts a `send_live` with `digest="x"` on `Website` of "site"
      Then the attempt aborts with `Unauthenticated`
      When "carlos" attempts a `send_live` with `digest="x"` on `Website` of "site"
      Then the attempt aborts with `PermissionDenied`
      And as "carlos", `status` on the `Website` for "site" aborts with `PermissionDenied`

  @wip
  Scenario: Sending live when the website already has everything changes nothing
    Then as "alice", `status` on the `Website` for "site" eventually has `message="Took in 1 post from the website."` within 15 seconds
    And as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `0` within 15 seconds
    When "alice" opens the web app at "/website" in light mode
    Then "alice" eventually sees "Nothing is waiting." in the web app within 15 seconds
    And the website has had 0 commits from the CMS

  @wip
  Scenario: When GitHub is down, the update keeps trying until it takes
    The update carries on after the click that started it: a failure
    that isn't the editors' to fix is tried again, not given up on.

    Given GitHub fails the next 2 times it is asked to commit
    When "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
    And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
    Then as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `2` within 15 seconds
    When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
    And "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
    Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 2 changed files written."` and `failed=false` within 60 seconds
    And the website has "src/content/blog/hello.md" with "title: \"Hello\""

  @wip
  Rule: A post that's on the website can be opened there from its page
    A post's page in the CMS has a "View on the website" link to the
    post on the blog, from when the post is sent live until it's taken
    off. Vercel rebuilds the blog in about a minute after an update, so
    a just-published post may not show there at once.

    Scenario: A live post's page links to it on the website
      When "alice" opens the web app at "/posts/sample-post" in light mode
      Then "alice" eventually sees "Published · on the live site" in the web app within 15 seconds
      And "alice" sees "View on the website" in the web app

    Scenario: A draft's page has no link to the website
      Given "alice" does a `new_post` with `slug="not-yet"` and `kind="how_to"` and `text={title: "Not yet", authorship: "human"}` on `Blog` of "mokira"
      When "alice" opens the web app at "/posts/not-yet" in light mode
      Then "alice" eventually sees "Not published yet" in the web app within 15 seconds
      And "alice" does not see "View on the website" in the web app

  @wip
  Scenario: An editor follows the website from the CMS
    When "alice" opens the web app at "/website" in light mode
    Then "alice" eventually sees "Took in 1 post from the website." in the web app within 15 seconds
    And "alice" sees "mokiraai/website" in the web app
    And "alice" sees "No staging site is connected yet." in the web app
