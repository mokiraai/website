Feature: Editors write and publish blog posts
  An editor on the Mokira team writes a blog post in the CMS: a title,
  a one-line summary, a kind (a how-to or a perspective) and a body in
  Markdown. It is a draft only the team sees until an editor publishes
  it; then it is on the blog at `/blog/<address>/`, and the CMS's list
  of posts shows it as published. Editing a published post changes the
  draft only, until it is published again. Every published post names
  the person on the team who owns it and says how it was written.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "ben" signs in as "ben@example.com"
    And "carlos" signs in as "carlos@example.com"
    And "anonymous" is an unauthenticated user

  @wip
  Scenario: Alice starts a post, and it's a draft she owns
    When "alice" does a `new_post` with `slug="running-a-model-on-your-mac"` and `kind="how_to"` and `text={title: "Running a model on your Mac", summary: "Two clicks.", body: "Hello."}` on `Blog` of "mokira"
    Then as "alice", `draft` on the `Post` for "running-a-model-on-your-mac" has `text.title="Running a model on your Mac"` and `is_published=false` and `draft_changed=true` and `owner_name="Alice"` and `author="Alice"`
    And as "alice", `published` on the `Post` for "running-a-model-on-your-mac" aborts with `NotPublishedError`
    And as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `0`
    And as "ben", `posts` on the `Blog` for "mokira" has `posts` of length `1` and `posts[0].slug="running-a-model-on-your-mac"`

  @wip
  Scenario: Alice writes a post in the CMS and publishes it
    When "alice" opens the web app at "/posts/new" in light mode
    And "alice" fills "Title" in the web app with `"Running a model on your Mac"`
    And "alice" clicks the "Create draft" button in the web app
    Then "alice" eventually sees "Not published yet" in the web app within 10 seconds
    And "alice" sees the web app at "/posts/running-a-model-on-your-mac"
    When "alice" fills "Summary" in the web app with `"Two clicks, and it's running."`
    And "alice" fills "Body" in the web app with `"## Start here\n\nOpen the launcher."`
    And "alice" selects "Human written" in "Authorship" in the web app
    And "alice" checks "A person edited this post" in the web app
    Then "alice" eventually sees "Start here" in the "Preview" region in the web app within 10 seconds
    When "alice" clicks the "Publish" button in the web app
    Then "alice" eventually sees "Published · no website connected" in the web app within 10 seconds
    And as "alice", `published` on the `Post` for "running-a-model-on-your-mac" has `text.summary="Two clicks, and it's running."` and `text.authorship="human"` and `text.human_edited=true` and `human_edited_by="Alice"`

  @wip
  Scenario: Ben drags Alice's draft onto Published, and Alice's board shows it at once
    Alice has the board open the whole time; the post moves on it as
    Ben publishes, with no reload.

    Given "alice" does a `new_post` with `slug="hello"` and `kind="perspective"` and `text={title: "Hello, Mokira", summary: "A first post.", body: "Hi.", authorship: "human"}` on `Blog` of "mokira"
    When "alice" opens the web app in light mode
    And "ben" opens the web app in light mode
    Then "alice" eventually sees "Hello, Mokira" in the "Drafts" region in the web app within 10 seconds
    And "ben" eventually sees "Hello, Mokira" in the "Drafts" region in the web app within 10 seconds
    When "ben" drags the "Post: Hello, Mokira" listitem onto the "Published" region in the web app
    Then "ben" eventually sees "Hello, Mokira" in the "Published" region in the web app within 10 seconds
    And "alice" eventually sees "Hello, Mokira" in the "Published" region in the web app within 10 seconds
    And as "alice", `published` on the `Post` for "hello" has `published_by="Ben"` and `owner_name="Alice"`

  @wip
  Scenario: Someone not on the team who signs in is told the CMS is for the team
    When "carlos" opens the web app in light mode
    Then "carlos" eventually sees "Mokira team only" in the web app within 10 seconds
    And "carlos" does not see "New post" in the web app

  @wip
  Rule: Only an editor may see drafts, or write, publish or discard them
    The team is kept in the CMS by the address each editor's sign-in
    verified. Anyone else, signed in or not, can't see a draft or
    change anything.

    Scenario: Someone signed in but not on the team can't start a post
      When "carlos" attempts a `new_post` with `slug="carlos-was-here"` and `kind="perspective"` and `text={title: "Carlos was here"}` on `Blog` of "mokira"
      Then the attempt aborts with `PermissionDenied`
      And as "alice", `posts` on the `Blog` for "mokira" has `posts` of length `0`

    Scenario: Someone signed out can't start a post
      When "anonymous" attempts a `new_post` with `slug="hello"` and `kind="perspective"` and `text={title: "Hello"}` on `Blog` of "mokira"
      Then the attempt aborts with `Unauthenticated`

    Scenario: Someone not on the team can't see a draft, edit it or publish it
      Given "alice" does a `new_post` with `slug="a-draft"` and `kind="how_to"` and `text={title: "A draft", authorship: "human"}` on `Blog` of "mokira"
      Then as "carlos", `draft` on the `Post` for "a-draft" aborts with `PermissionDenied`
      And as "carlos", `posts` on the `Blog` for "mokira" aborts with `PermissionDenied`
      When "carlos" attempts an `edit` with `text={title: "Carlos was here", byline: "Alice"}` on `Post` of "a-draft"
      Then the attempt aborts with `PermissionDenied`
      When "carlos" attempts a `publish_post` with `slug="a-draft"` on `Blog` of "mokira"
      Then the attempt aborts with `PermissionDenied`
      And as "alice", `draft` on the `Post` for "a-draft" has `text.title="A draft"` and `is_published=false`

  @wip
  Rule: A post's address is its own
    Two posts never share an address, and an address is lower-case
    letters, digits and single hyphens. Starting a post at an address
    that's taken is refused, and the post already there is left as it
    was.

    Scenario: Starting a post at an address another post has
      Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello"}` on `Blog` of "mokira"
      When "ben" attempts a `new_post` with `slug="hello"` and `kind="perspective"` and `text={title: "Not Alice's"}` on `Blog` of "mokira"
      Then the attempt aborts with `AddressTakenError` with `slug="hello"`
      And as "alice", `draft` on the `Post` for "hello" has `text.title="Hello"` and `kind="how_to"` and `owner_name="Alice"`

    Scenario: An address that isn't lower-case words and hyphens
      When "alice" attempts a `new_post` with `slug="Hello World"` and `kind="how_to"` and `text={title: "Hello"}` on `Blog` of "mokira"
      Then the attempt aborts with `InvalidAddressError` with `slug="Hello World"`

    Scenario: A kind that isn't a how-to or a perspective
      When "alice" attempts a `new_post` with `slug="hello"` and `kind="press_release"` and `text={title: "Hello"}` on `Blog` of "mokira"
      Then the attempt aborts with `InvalidKindError` with `kind="press_release"`

  @wip
  Rule: A post isn't published without an owner and an authorship label
    The owner is someone on the team, responsible for the post inside
    the CMS; the blog names its author (see authors.feature). The authorship label says who wrote the words: Human written,
    Human and AI written, or AI written. "Human edited" is optional,
    and shown only when an editor confirms a person edited the post;
    the CMS records who confirmed it.

    Scenario: A post with no authorship label isn't published until it has one
      Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", summary: "s", body: "b"}` on `Blog` of "mokira"
      When "alice" attempts a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then the attempt aborts with `MissingBylineError` with `slug="hello"` and `missing=["authorship"]`
      And as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `0`
      When "alice" does an `edit` with `text={title: "Hello", summary: "s", body: "b", authorship: "human_and_ai", byline: "Alice"}` on `Post` of "hello"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `published` on the `Post` for "hello" has `text.authorship="human_and_ai"` and `text.human_edited=false` and `owner_name="Alice"`

    Scenario: A label that isn't one of the three is refused
      Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello"}` on `Blog` of "mokira"
      When "alice" attempts an `edit` with `text={title: "Hello", authorship: "robot", byline: "Alice"}` on `Post` of "hello"
      Then the attempt aborts with `InvalidAuthorshipError` with `authorship="robot"`

    Scenario: Ticking "Human edited" records who confirmed it
      Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "ai"}` on `Blog` of "mokira"
      When "ben" does an `edit` with `text={title: "Hello", authorship: "ai", human_edited: true, byline: "Alice"}` on `Post` of "hello"
      Then as "alice", `draft` on the `Post` for "hello" has `human_edited_by="Ben"`
      When "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `published` on the `Post` for "hello" has `text.human_edited=true` and `human_edited_by="Ben"`

    Scenario: A post handed to Ben is Ben's, still under Alice's name
      Given "alice" does a `new_post` with `slug="hello"` and `kind="perspective"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      When "alice" does an `assign_owner` with `slug="hello"` and `email="ben@example.com"` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `published_posts` on the `Blog` for "mokira" has `posts[0].owner_name="Ben"`
      And as "alice", `published` on the `Post` for "hello" has `text.byline="Alice"`

    Scenario: A post can't be handed to someone not on the team
      Given "alice" does a `new_post` with `slug="hello"` and `kind="perspective"` and `text={title: "Hello"}` on `Blog` of "mokira"
      When "alice" attempts an `assign_owner` with `slug="hello"` and `email="carlos@example.com"` on `Blog` of "mokira"
      Then the attempt aborts with `NotOnTeamError` with `email="carlos@example.com"`
      And as "alice", `draft` on the `Post` for "hello" has `owner_name="Alice"`

  @wip
  Rule: Publishing puts the whole draft live at once, and records when and by whom
    The post and the blog's list of published posts change in the same
    step, so the list never shows a post that isn't published, or misses
    one that is.

    Scenario: Ben publishes Alice's post, and it's on the blog's list
      Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", summary: "A first post.", body: "Hi.", authorship: "human"}` on `Blog` of "mokira"
      When "ben" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `1` and `posts[0].slug="hello"` and `posts[0].title="Hello"` and `posts[0].owner_name="Alice"` and `posts[0].kind="how_to"`
      And as "alice", `published` on the `Post` for "hello" has `text.body="Hi."` and `published_by="Ben"` and `is_published=true`
      And as "alice", `draft` on the `Post` for "hello" has `draft_changed=false`

    Scenario: An edit to a published post stays out until it's published again
      Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      When "ben" does an `edit` with `text={title: "Hello again", authorship: "human", byline: "Alice"}` on `Post` of "hello"
      Then as "alice", `published` on the `Post` for "hello" has `text.title="Hello"`
      And as "alice", `published_posts` on the `Blog` for "mokira" has `posts[0].title="Hello"`
      And as "alice", `draft` on the `Post` for "hello" has `text.title="Hello again"` and `draft_changed=true`
      When "ben" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `published_posts` on the `Blog` for "mokira" has `posts` of length `1` and `posts[0].title="Hello again"`

  @wip
  Rule: Publishing with nothing changed is refused

    Scenario: Publishing a post a second time with no changes
      Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      When "ben" attempts a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then the attempt aborts with `NothingToPublishError` with `slug="hello"`

    Scenario: Publishing a post no one started
      When "alice" attempts a `publish_post` with `slug="no-such-post"` on `Blog` of "mokira"
      Then the attempt aborts with `NoSuchPostError` with `slug="no-such-post"`

  @wip
  Rule: Discarding a draft puts it back to what's published

    Scenario: Ben throws away an edit to a published post
      Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      And "ben" does an `edit` with `text={title: "Something else", authorship: "ai", byline: "Alice"}` on `Post` of "hello"
      When "ben" does a `discard_draft` on `Post` of "hello"
      Then as "alice", `draft` on the `Post` for "hello" has `text.title="Hello"` and `text.authorship="human"` and `draft_changed=false`

    Scenario: A post never published keeps its draft
      Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello"}` on `Blog` of "mokira"
      When "alice" does a `discard_draft` on `Post` of "hello"
      Then as "alice", `draft` on the `Post` for "hello" has `text.title="Hello"` and `draft_changed=true`
