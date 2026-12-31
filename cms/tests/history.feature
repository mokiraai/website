Feature: The CMS keeps a history of every change to a post
  Every change to a post is kept: who made it, when, and what changed,
  so the team can see how a post came to read as it does. Each post
  has its own history, and the CMS keeps one log of every change
  across the blog, newest first.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "ben" signs in as "ben@example.com"
    And "carlos" signs in as "carlos@example.com"
    And "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", summary: "s", body: "b", authorship: "human"}` on `Blog` of "mokira"

  @wip
  Scenario: A new post's history starts with who created it
    Then as "alice", `history` with `subject="post-hello"` on the `Activity` for "mokira" has `entries` of length `1` and `entries[0].action="created"` and `entries[0].who="Alice"` and `entries[0].detail="How-to"` and `entries[0].title="Hello"`

  @wip
  Rule: One person's saves to a post within 30 minutes are one entry
    An editor saves as they leave each field, so a sitting of writing
    would otherwise be dozens of entries.

    Scenario: Alice changes the title, then the body
      When "alice" does an `edit` with `text={title: "Hello there", summary: "s", body: "b", authorship: "human", byline: "Alice"}` on `Post` of "hello"
      And "alice" does an `edit` with `text={title: "Hello there", summary: "s", body: "A longer body.", authorship: "human", byline: "Alice"}` on `Post` of "hello"
      Then as "alice", `history` with `subject="post-hello"` on the `Activity` for "mokira" has `entries` of length `2` and `entries[0].action="edited"` and `entries[0].detail="title, body"` and `entries[0].who="Alice"`

    Scenario: Two people's edits are two entries
      When "alice" does an `edit` with `text={title: "Hello there", summary: "s", body: "b", authorship: "human", byline: "Alice"}` on `Post` of "hello"
      And "ben" does an `edit` with `text={title: "Hello there", summary: "A better summary.", body: "b", authorship: "human", byline: "Alice"}` on `Post` of "hello"
      Then as "alice", `history` with `subject="post-hello"` on the `Activity` for "mokira" has `entries` of length `3` and `entries[0].who="Ben"` and `entries[0].detail="summary"` and `entries[1].who="Alice"`

  @wip
  Rule: Every publish says what it changed

    Scenario: The first publish, and one after an edit
      When "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `history` with `subject="post-hello"` on the `Activity` for "mokira" has `entries[0].action="published"` and `entries[0].detail="for the first time"`
      When "ben" does an `edit` with `text={title: "Hello", summary: "A new summary.", body: "b", authorship: "human", byline: "Alice"}` on `Post` of "hello"
      And "ben" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `history` with `subject="post-hello"` on the `Activity` for "mokira" has `entries[0].action="published"` and `entries[0].detail="summary changed"` and `entries[0].who="Ben"`

  @wip
  Scenario: The log across the blog shows every change, newest first
    Given "ben" does a `new_post` with `slug="another"` and `kind="perspective"` and `text={title: "Another", authorship: "ai"}` on `Blog` of "mokira"
    When "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
    Then as "ben", `recent` on the `Activity` for "mokira" has `entries` of length `3` and `entries[0].action="published"` and `entries[0].title="Hello"` and `entries[1].title="Another"` and `entries[2].title="Hello"`

  @wip
  Scenario: Someone not on the team can't read the history
    Then as "carlos", `recent` on the `Activity` for "mokira" aborts with `PermissionDenied`
    And as "carlos", `history` with `subject="post-hello"` on the `Activity` for "mokira" aborts with `PermissionDenied`

  @wip
  Scenario: Every page in dark mode
    Given "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
    And "alice" does a `new_post` with `slug="a-draft"` and `kind="perspective"` and `text={title: "A draft in progress"}` on `Blog` of "mokira"
    When "alice" opens the web app in dark mode
    Then "alice" eventually sees "A draft in progress" in the "Drafts" region in the web app within 10 seconds
    When "alice" opens the web app at "/posts/hello" in dark mode
    Then "alice" eventually sees "Published · no website connected" in the web app within 10 seconds
    When "alice" opens the web app at "/posts/new" in dark mode
    Then "alice" eventually sees "Give it a title and an address" in the web app within 10 seconds
    When "alice" opens the web app at "/activity" in dark mode
    Then "alice" eventually sees "Every change to the blog" in the web app within 10 seconds
    When "alice" opens the web app at "/website" in dark mode
    Then "alice" eventually sees "No website is connected yet." in the web app within 10 seconds
