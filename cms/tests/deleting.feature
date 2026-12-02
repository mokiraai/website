Feature: Editors delete a post they no longer want
  An editor deletes a post that isn't on the website: it leaves every
  board at once, with its draft and its history, and its address is
  free for a new post. The editor confirms first, since a deletion
  can't be undone, and the log across the blog keeps who deleted it.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "ben" signs in as "ben@example.com"
    And "carlos" signs in as "carlos@example.com"
    And "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", summary: "s", body: "b", authorship: "human"}` on `Blog` of "mokira"

  Rule: Only a post that's off the website can be deleted
    A live post is unpublished first, so deleting can never take a page
    off the website without anyone deciding to.

    Scenario: Ben deletes Alice's draft
      When "ben" does a `delete_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `post_draft` with `slug="hello"` on the `Blog` for "mokira" has `found=false`
      And as "alice", `posts` on the `Blog` for "mokira" has `posts` of length `0`
      And as "alice", `recent` on the `Activity` for "mokira" has `entries[0].action="deleted"` and `entries[0].who="Ben"` and `entries[0].title="Hello"`

    Scenario: A live post can't be deleted
      Given "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      When "ben" attempts a `delete_post` with `slug="hello"` on `Blog` of "mokira"
      Then the attempt aborts with `StillPublishedError` with `slug="hello"`
      And as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `1`

    Scenario: A post taken off the website can be deleted
      Given "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      And "alice" does an `unpublish_post` with `slug="hello"` on `Blog` of "mokira"
      When "ben" does a `delete_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `post_draft` with `slug="hello"` on the `Blog` for "mokira" has `found=false`

    Scenario: An address no post has can't be deleted
      When "ben" attempts a `delete_post` with `slug="nothing-here"` on `Blog` of "mokira"
      Then the attempt aborts with `NoSuchPostError` with `slug="nothing-here"`

    Scenario: Someone not on the team can't delete a post
      When "carlos" attempts a `delete_post` with `slug="hello"` on `Blog` of "mokira"
      Then the attempt aborts with `PermissionDenied`
      And as "alice", `post_draft` with `slug="hello"` on the `Blog` for "mokira" has `found=true`

  Rule: A deleted post's address starts over
    A new post at the address of a deleted one is a new post: none of
    the old one's words, dates or history come back with it.

    Scenario: Ben starts a new post where a deleted one was
      Given "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      And "alice" does an `unpublish_post` with `slug="hello"` on `Blog` of "mokira"
      And "ben" does a `delete_post` with `slug="hello"` on `Blog` of "mokira"
      When "ben" does a `new_post` with `slug="hello"` and `kind="perspective"` and `text={title: "Hello again"}` on `Blog` of "mokira"
      Then as "alice", `draft` on the `Post` for "hello" has `text.title="Hello again"` and `text.body=""` and `kind="perspective"` and `owner_name="Ben"` and `is_published=false` and `first_published_at=""`
      And as "alice", `history` with `subject="post-hello"` on the `Activity` for "mokira" has `entries` of length `1` and `entries[0].action="created"` and `entries[0].who="Ben"`

  Scenario: Alice deletes a draft from its page, and it leaves Ben's board at once
    Given "alice" does a `new_post` with `slug="keep-me"` and `kind="perspective"` and `text={title: "Keep me"}` on `Blog` of "mokira"
    When "ben" opens the web app in light mode
    Then "ben" eventually sees "Hello" in the "Drafts" region in the web app within 10 seconds
    When "alice" opens the web app at "/posts/hello" in light mode
    And "alice" clicks the "Delete post" button in the web app
    Then "alice" sees "This can't be undone." in the web app
    When "alice" clicks the "Delete for good" button in the web app
    Then "alice" sees the web app at "/"
    And "ben" eventually no longer sees "Hello" in the "Drafts" region in the web app within 10 seconds
    And "ben" eventually sees "Keep me" in the "Drafts" region in the web app within 10 seconds
    And as "alice", `post_draft` with `slug="hello"` on the `Blog` for "mokira" has `found=false`
