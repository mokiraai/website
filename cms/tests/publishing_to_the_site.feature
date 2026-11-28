Feature: Publishing updates the website
  Within seconds of a publish, the CMS writes every published post as
  a Markdown file in the website's repository on GitHub, under
  `src/content/blog/`, straight onto the branch the website is built
  from, so Vercel rebuilds the blog. Only the CMS's files change: a
  published post's file is written, a post no longer published has its
  file taken out, and nothing else in the repository is touched. The
  update carries on after the publish that started it, and an editor
  can see how the last one went, and run it again.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "carlos" signs in as "carlos@example.com"
    And "anonymous" is an unauthenticated user

  @wip
  Rule: The website has exactly the posts that are published, and no draft
    The blog folder holds one file per published post, in the format
    the website reads, and only the files that changed are written.

    Scenario: The first check takes out a post nobody published here
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 file taken out."` within 15 seconds
      And the website has no "src/content/blog/sample-post.md"
      And the website still has "src/pages/index.astro"
      And the website still has "README.md"

    Scenario: A publish reaches the website within seconds
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 file taken out."` within 15 seconds
      When "alice" does a `new_post` with `slug="running-a-model-on-your-mac"` and `kind="how_to"` and `text={title: "Running a model: on your Mac", summary: "Two clicks.", body: "## Start\n\nHello.", authorship: "human", human_edited: true}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="running-a-model-on-your-mac"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 changed file written."` within 15 seconds
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "title: \"Running a model: on your Mac\""
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "owner: \"Alice\""
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "kind: \"how_to\""
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "order: 1"
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "human_edited: true"
      And the website has "src/content/blog/running-a-model-on-your-mac.md" with "## Start"
      And as "alice", `status` on the `Website` for "site" has `last_commit_url` containing `"https://github.com/mtrifiro/mokira-platform/commit/"`

    Scenario: A draft nobody has published stays off the website
      Given "alice" does a `new_post` with `slug="not-yet"` and `kind="how_to"` and `text={title: "Not yet", authorship: "human"}` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 file taken out."` within 15 seconds
      And the website has no "src/content/blog/not-yet.md"

    Scenario: Unpublishing a post takes its file out
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 file taken out."` within 15 seconds
      When "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 changed file written."` within 15 seconds
      And the website has "src/content/blog/hello.md" with "title: \"Hello\""
      When "alice" does an `unpublish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 file taken out."` within 15 seconds
      And the website has no "src/content/blog/hello.md"

  @wip
  Rule: Only an editor sees how the website was updated, or updates it

    Scenario: Someone not on the team, or signed out, can't update the website or see it
      When "anonymous" attempts an `update_now` on `Website` of "site"
      Then the attempt aborts with `Unauthenticated`
      When "carlos" attempts an `update_now` on `Website` of "site"
      Then the attempt aborts with `PermissionDenied`
      And as "carlos", `status` on the `Website` for "site" aborts with `PermissionDenied`

  @wip
  Scenario: Updating the website when it already has everything changes nothing
    Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 file taken out."` within 15 seconds
    When "alice" does an `update_now` on `Website` of "site"
    Then as "alice", `status` on the `Website` for "site" eventually has `message="The website already has everything published here."` within 15 seconds
    And the website has had 1 commits from the CMS

  @wip
  Scenario: When GitHub is down, the update keeps trying until it takes
    The update carries on after the publish that started it: a failure
    that isn't the editors' to fix is tried again, not given up on.

    Given GitHub fails the next 2 times it is asked to commit
    When "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
    And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
    Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 changed file written."` and `failed=false` within 60 seconds
    And the website has "src/content/blog/hello.md" with "title: \"Hello\""

  @wip
  Scenario: An editor follows the website from the CMS, and updates it
    When "alice" opens the web app at "/website" in light mode
    Then "alice" eventually sees "Website updated: 1 file taken out." in the web app within 15 seconds
    And "alice" sees "mtrifiro/mokira-platform" in the web app
    When "alice" clicks the "Update the website now" button in the web app
    Then "alice" eventually sees "The website already has everything published here." in the web app within 15 seconds
