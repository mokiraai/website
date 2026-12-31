Feature: Editors take a post off the website without losing it
  An editor unpublishes a post to take it off the blog. It leaves the
  blog's list at once, and the next update of the website takes its
  file out. Nothing is lost: it is a draft again, with its words, owner
  and labels, and publishing it again puts it back under the day it
  was first published.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "ben" signs in as "ben@example.com"
    And "carlos" signs in as "carlos@example.com"
    And "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", summary: "s", body: "b", authorship: "human", human_edited: true}` on `Blog` of "mokira"
    And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"

  @wip
  Rule: An unpublished post is nowhere a reader can see it

    Scenario: Ben takes Alice's post off the blog
      When "ben" does an `unpublish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `0`
      And as "alice", `published` on the `Post` for "hello" aborts with `NotPublishedError`
      And as "alice", `draft` on the `Post` for "hello" has `is_published=false` and `draft_changed=true`

    Scenario: A post that isn't published can't be unpublished
      Given "ben" does an `unpublish_post` with `slug="hello"` on `Blog` of "mokira"
      When "ben" attempts an `unpublish_post` with `slug="hello"` on `Blog` of "mokira"
      Then the attempt aborts with `NotPublishedError` with `slug="hello"`

    Scenario: Someone not on the team can't take a post off the blog
      When "carlos" attempts an `unpublish_post` with `slug="hello"` on `Blog` of "mokira"
      Then the attempt aborts with `PermissionDenied`
      And as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `1`

  @wip
  Rule: Unpublishing loses nothing

    Scenario: Publishing it again brings it back as it was, under its first day
      Given as "alice", `published` on the `Post` for "hello" has `first_published_at` saved as <first published>
      When "ben" does an `unpublish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `draft` on the `Post` for "hello" has `text.title="Hello"` and `text.body="b"` and `text.human_edited=true` and `owner_name="Alice"` and `human_edited_by="Alice"`
      When "ben" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `published` on the `Post` for "hello" has `first_published_at=<first published>` and `published_by="Ben"`
      And as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `1` and `posts[0].published_at=<first published>`

  @wip
  Scenario: Ben drags a live post onto Drafts to take it off the website
    When "ben" opens the web app in light mode
    Then "ben" eventually sees "Hello" in the "Published" region in the web app within 10 seconds
    When "ben" drags the "Post: Hello" listitem onto the "Drafts" region in the web app
    Then "ben" eventually sees "Hello" in the "Drafts" region in the web app within 10 seconds
    And as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `0`
