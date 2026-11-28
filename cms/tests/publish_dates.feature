Feature: Editors set a post's publish date, and the blog lists posts newest first
  A post is dated the day it was first published, and the blog lists
  posts newest first by that date. An editor can give a post another
  day, for a post that first appeared somewhere else, say; the new day
  waits in the draft and reaches the blog, and its place in the list,
  when the post is next published.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "alice" does a `new_post` with `slug="older"` and `kind="how_to"` and `text={title: "Older", authorship: "human"}` on `Blog` of "mokira"
    And "alice" does a `publish_post` with `slug="older"` on `Blog` of "mokira"
    And "alice" does a `new_post` with `slug="newer"` and `kind="perspective"` and `text={title: "Newer", authorship: "human"}` on `Blog` of "mokira"
    And "alice" does a `publish_post` with `slug="newer"` on `Blog` of "mokira"

  @wip
  Rule: The blog lists published posts newest first

    Scenario: The post published last is first
      Then as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `2` and `posts[0].slug="newer"` and `posts[1].slug="older"`

  @wip
  Rule: A new publish date reaches the blog only when the post is published

    Scenario: Alice dates the newer post back to January
      When "alice" does a `set_publish_date` with `date="2026-01-15"` on `Post` of "newer"
      Then as "alice", `draft` on the `Post` for "newer" has `publish_date="2026-01-15"` and `draft_changed=true`
      And as "alice", `published_posts` on the `Blog` for "mokira" has `posts[0].slug="newer"`
      When "alice" does a `publish_post` with `slug="newer"` on `Blog` of "mokira"
      Then as "alice", `published` on the `Post` for "newer" has `first_published_at` containing `"2026-01-15"`
      And as "alice", `draft` on the `Post` for "newer" has `publish_date=""`
      And as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `2` and `posts[0].slug="older"` and `posts[1].slug="newer"`

  @wip
  Rule: A publish date is a real day, today or earlier

    Scenario: A day in the future
      When "alice" attempts a `set_publish_date` with `date="2999-01-01"` on `Post` of "older"
      Then the attempt aborts with `InvalidPublishDateError` with `date="2999-01-01"`

    Scenario: Something that isn't a day
      When "alice" attempts a `set_publish_date` with `date="next tuesday"` on `Post` of "older"
      Then the attempt aborts with `InvalidPublishDateError` with `date="next tuesday"`
