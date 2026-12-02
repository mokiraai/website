Feature: Posts have a published author and an internal owner
  The author is the byline readers see, "Published by ...": someone on
  the team, Mokira Team, or a guest, named in a box of their own. The
  owner is who on the team is responsible for the post. It is always
  someone who can sign in, and the website never shows it. A new post's
  author is its owner, and handing the post to another owner leaves the
  author as it was.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "ben" signs in as "ben@example.com"
    And "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", summary: "s", body: "b", authorship: "human"}` on `Blog` of "mokira"

  Scenario: A new post's author is its owner
    Then as "alice", `draft` on the `Post` for "hello" has `text.byline="Alice"` and `owner_name="Alice"`

  Rule: The author is what the blog shows; the owner stays inside the CMS

    Scenario: Alice makes Mokira Team the author, and stays the owner
      When "alice" does an `edit` with `text={title: "Hello", summary: "s", body: "b", authorship: "human", byline: "Mokira Team"}` on `Post` of "hello"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `published` on the `Post` for "hello" has `text.byline="Mokira Team"`
      And as "alice", `draft` on the `Post` for "hello" has `owner_name="Alice"`
      And as "alice", `history` with `subject="post-hello"` on the `Activity` for "mokira" has `entries[1].action="edited"` and `entries[1].detail="author"`

    Scenario: Handing the post to Ben leaves its author as it was
      When "alice" does an `assign_owner` with `slug="hello"` and `email="ben@example.com"` on `Blog` of "mokira"
      Then as "alice", `draft` on the `Post` for "hello" has `owner_name="Ben"` and `text.byline="Alice"`

    Scenario: A live post handed to Ben has nothing new to publish
      Given "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      When "alice" does an `assign_owner` with `slug="hello"` and `email="ben@example.com"` on `Blog` of "mokira"
      Then as "alice", `draft` on the `Post` for "hello" has `owner_name="Ben"` and `draft_changed=false`

    Scenario: Mokira Team can't own a post
      When "alice" attempts an `assign_owner` with `slug="hello"` and `email="mokira-team"` on `Blog` of "mokira"
      Then the attempt aborts with `NotOnTeamError` with `email="mokira-team"`

  Rule: A post isn't published without an author

    Scenario: A guest's post goes out under the guest's name
      When "ben" does an `edit` with `text={title: "Hello", summary: "s", body: "b", authorship: "human", byline: "Jane Guest"}` on `Post` of "hello"
      And "ben" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `published` on the `Post` for "hello" has `text.byline="Jane Guest"`

    Scenario: A guest with no name can't be published
      When "ben" does an `edit` with `text={title: "Hello", summary: "s", body: "b", authorship: "human", byline: ""}` on `Post` of "hello"
      And "ben" attempts a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then the attempt aborts with `MissingBylineError` with `slug="hello"` and `missing=["author"]`

  Scenario: Alice picks Mokira Team in the Author menu
    When "alice" opens the web app at "/posts/hello" in light mode
    Then "alice" eventually sees "Not published yet" in the web app within 10 seconds
    When "alice" selects "Mokira Team" in "Author" in the web app
    Then as "alice", `draft` on the `Post` for "hello" eventually has `text.byline="Mokira Team"` within 10 seconds

  Scenario: Ben names a guest as the author
    When "ben" opens the web app at "/posts/hello" in light mode
    Then "ben" eventually sees "Not published yet" in the web app within 10 seconds
    When "ben" selects "Guest…" in "Author" in the web app
    And "ben" fills "Guest name" in the web app with `"Jane Guest"`
    And "ben" presses "Tab" in the web app
    Then as "alice", `draft` on the `Post` for "hello" eventually has `text.byline="Jane Guest"` within 10 seconds
    And "ben" eventually sees "Published by Jane Guest" in the web app within 10 seconds
