Feature: Staging can be a copy of the website on this computer
  With no staging site online, staging is a checkout of the website
  in a folder here, and its own dev server shows it. A publish writes the
  post files into the folder. The CMS commits and pushes nothing there.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging already has everything published here."` within 15 seconds

  @wip
  Scenario: A published post is written into the folder, and unpublishing takes it out
    When "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
    And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
    Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging updated: 2 changed files written."` within 15 seconds
    And the staging folder has "src/content/blog/hello.md" with "Hello"
    And the staging folder has only post files that are whole
    And the website has no "src/content/blog/hello.md"
    When "alice" does an `unpublish_post` with `slug="hello"` on `Blog` of "mokira"
    Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging updated: 1 changed file written and 1 file taken out."` within 15 seconds
    And the staging folder has no "src/content/blog/hello.md"

  @wip
  Scenario: A post edited in the folder by hand keeps that edit
    Given someone edits "src/content/blog/sample-post.md" in the staging folder
    When "alice" does an `edit` with `text={title: "A better title", summary: "Still a sample.", body: "Hello.", authorship: "human", byline: "Alice"}` on `Post` of "sample-post"
    And "alice" does a `publish_post` with `slug="sample-post"` on `Blog` of "mokira"
    Then as "alice", `status` on the `Website` for "staging" eventually has `left_alone` of length `1` and `left_alone[0].reason="changed"` within 15 seconds
    And the staging folder has "src/content/blog/sample-post.md" with "edited by hand"

  @wip
  Scenario: The Website page says where the folder is
    When "alice" opens the web app at "/website" in light mode
    Then "alice" eventually sees "Staging already has everything published here." in the web app within 15 seconds
    And "alice" eventually sees "website-staging" in the "Staging" region in the web app within 5 seconds

  @wip @no_live_website
  Scenario: With no live website, the CMS starts from the posts in the folder
    A site that isn't online yet is written here first. Its posts are the
    folder's, and there is nowhere to send them live to.

    Then as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `1` and `posts[0].slug="sample-post"`
    When "alice" does an `edit` with `text={title: "A better title", summary: "Still a sample.", body: "Hello.", authorship: "human", byline: "Alice"}` on `Post` of "sample-post"
    And "alice" does a `publish_post` with `slug="sample-post"` on `Blog` of "mokira"
    Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging updated: 1 changed file written."` within 15 seconds
    And the staging folder has "src/content/blog/sample-post.md" with "A better title"
    When "alice" attempts a `send_live` with `digest="x"` on `Website` of "site"
    Then the attempt aborts with `NoWebsiteError`
    And the website has had 0 commits from the CMS
    When "alice" opens the web app at "/posts/sample-post" in light mode
    Then "alice" eventually sees "Published · on staging" in the web app within 15 seconds

  @wip @no_live_website
  Scenario: The live website is connected later
    Once the site goes online, what's live and what the CMS has may
    differ. The CMS keeps its own version, writes nothing to the live
    website by itself, and lists the difference for Send live.

    When "alice" does an `edit` with `text={title: "A better title", summary: "Still a sample.", body: "Hello.", authorship: "human", byline: "Alice"}` on `Post` of "sample-post"
    And "alice" does a `publish_post` with `slug="sample-post"` on `Blog` of "mokira"
    Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging updated: 1 changed file written."` within 15 seconds
    Given the live website is connected
    Then as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `1` and `waiting[0].change="changed"` within 15 seconds
    And as "alice", `published` on the `Post` for "sample-post" has `text.title="A better title"`
    And the website has had 0 commits from the CMS
    When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
    And "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
    Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 changed file written."` within 15 seconds
    And the website has "src/content/blog/sample-post.md" with "A better title"
