Feature: Editors preview a draft as the blog will show it
  From a post's page, an editor opens the draft full-page in the
  website's own look, to read it the way readers will before it goes
  out. A strip across the top says it's a preview and not published.
  It shows the latest saved words, and follows edits as they are saved.
  How the post was written stays in the CMS: readers aren't shown it.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "ben" signs in as "ben@example.com"
    And "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", summary: "A first post.", body: "## Getting started\n\nHi there.", authorship: "human"}` on `Blog` of "mokira"

  Scenario: Alice reads her draft full-page before publishing it
    When "alice" opens the web app at "/posts/hello" in light mode
    Then "alice" eventually sees "Not published yet" in the web app within 10 seconds
    And "alice" sees the "Preview" link in the web app is enabled
    When "alice" opens the web app at "/posts/hello/preview" in light mode
    Then "alice" eventually sees "Preview · not published" in the web app within 10 seconds
    And "alice" sees "Getting started" in the web app
    And "alice" sees "Alice" in the web app
    And "alice" does not see "Published by" in the web app
    And "alice" does not see "Human written" in the web app

  Scenario: Ben's edit shows up in Alice's open preview
    When "alice" opens the web app at "/posts/hello/preview" in light mode
    Then "alice" eventually sees "Getting started" in the web app within 10 seconds
    When "ben" does an `edit` with `text={title: "Hello, Mokira", summary: "A first post.", body: "## Getting going\n\nHi there.", authorship: "human", byline: "Alice"}` on `Post` of "hello"
    Then "alice" eventually sees "Getting going" in the web app within 10 seconds
    And "alice" sees "Hello, Mokira" in the web app

  Scenario: A live post's preview shows its changes, not what's on the website
    Given "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
    And "alice" does an `edit` with `text={title: "Hello", summary: "A first post.", body: "## Not out yet\n\nHi there.", authorship: "human", byline: "Alice"}` on `Post` of "hello"
    When "alice" opens the web app at "/posts/hello/preview" in light mode
    Then "alice" eventually sees "Not out yet" in the web app within 10 seconds

  Scenario: Previewing an address no post has says so
    When "alice" opens the web app at "/posts/nothing-here/preview" in light mode
    Then "alice" eventually sees "No post here" in the web app within 10 seconds
