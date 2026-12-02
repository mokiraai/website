Feature: A post can be owned by the Mokira team
  Besides any one person on the team, a post can belong to the Mokira
  team as a whole, and the blog then says it was published by Mokira
  Team. Mokira Team isn't a person: it can't sign in and isn't on the
  team list. Any editor can still edit and publish its posts.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "ben" signs in as "ben@example.com"
    And "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", summary: "s", body: "b", authorship: "human"}` on `Blog` of "mokira"

  Scenario: Ben hands Alice's post to the Mokira team and publishes it
    When "ben" does an `assign_owner` with `slug="hello"` and `email="mokira-team"` on `Blog` of "mokira"
    Then as "alice", `draft` on the `Post` for "hello" has `owner_name="Mokira Team"` and `owner_email="mokira-team"`
    And as "alice", `history` with `subject="post-hello"` on the `Activity` for "mokira" has `entries[0].action="changed the owner"` and `entries[0].detail="to Mokira Team"`
    When "ben" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
    Then as "alice", `published` on the `Post` for "hello" has `owner_name="Mokira Team"` and `published_by="Ben"`
    And as "alice", `published_posts` on the `Blog` for "mokira" has `posts[0].owner_name="Mokira Team"`

  Scenario: A team-owned post is handed back to Alice
    Given "ben" does an `assign_owner` with `slug="hello"` and `email="mokira-team"` on `Blog` of "mokira"
    When "ben" does an `assign_owner` with `slug="hello"` and `email="alice@example.com"` on `Blog` of "mokira"
    Then as "alice", `draft` on the `Post` for "hello" has `owner_name="Alice"` and `owner_email="alice@example.com"`

  Scenario: Mokira Team isn't someone on the team
    Then as "alice", `team` on the `Site` for "mokira" has `team` of length `2`

  Scenario: Alice picks Mokira Team in the Owner menu
    When "alice" opens the web app at "/posts/hello" in light mode
    Then "alice" eventually sees "Not published yet" in the web app within 10 seconds
    When "alice" selects "Mokira Team" in "Owner" in the web app
    Then as "alice", `draft` on the `Post` for "hello" eventually has `owner_name="Mokira Team"` within 10 seconds
