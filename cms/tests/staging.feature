Feature: Editors see what they publish on staging before sending it live
  Publishing a post updates the staging site within seconds: a private
  copy of the website where the team reads the post as readers will.
  The live website changes only when an editor uses "Send live", which
  shows what is waiting and sends all of it at once.

  Neither update touches work done outside the CMS. A post file someone
  added or edited in the website's repository stays as they left it, and
  the CMS says so.

  Background:
    Given the application is up
    And the CMS is set up for Alice and Ben
    And "alice" signs in as "alice@example.com"
    And "carlos" signs in as "carlos@example.com"
    And "anonymous" is an unauthenticated user
    Then as "alice", `status` on the `Website` for "site" eventually has `message="Took in 1 post from the website."` within 15 seconds
    And as "alice", `status` on the `Website` for "staging" eventually has `message="Staging already has everything published here."` within 15 seconds

  @wip
  Rule: The live website changes only when an editor sends it live
    Publishing reaches staging by itself. The live website keeps what it
    has, however long that is, until someone on the team sends it live.

    Scenario: A published post is on staging, and waits to go live
      When "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging updated: 2 changed files written."` within 15 seconds
      And staging has "src/content/blog/hello.md" with "title: \"Hello\""
      And as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `2` and `waiting[0].slug="hello"` and `waiting[0].change="new"` and `waiting[1].slug="sample-post"` and `waiting[1].change="moved"` within 15 seconds
      And the website has no "src/content/blog/hello.md"
      And the website has had 0 commits from the CMS

    Scenario: An editor sends what's waiting live, and the history says who
      Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging updated: 2 changed files written."` within 15 seconds
      And as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `2` within 15 seconds
      When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
      And "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 2 changed files written."` and `waiting` of length `0` within 15 seconds
      And the website has "src/content/blog/hello.md" with "title: \"Hello\""
      And as "alice", `recent` on the `Activity` for "mokira" has `entries[0].action="sent the blog live"` and `entries[0].who="Alice"`

    Scenario: The old way of updating the website can't skip staging
      When "alice" attempts an `update_now` on `Website` of "site"
      Then the attempt aborts with `UseSendLiveError`
      And the website has had 0 commits from the CMS

    Scenario: Someone not on the team, or signed out, can't send anything live
      When "anonymous" attempts a `send_live` with `digest="x"` on `Website` of "site"
      Then the attempt aborts with `Unauthenticated`
      When "carlos" attempts a `send_live` with `digest="x"` on `Website` of "site"
      Then the attempt aborts with `PermissionDenied`

  @wip
  Rule: The live website only gets what staging already has
    What goes live is what an editor could read on staging, and what the
    page listed when they pressed the button.

    Scenario: A post published after the editor looked isn't sent by surprise
      Given as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
      And "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging updated: 2 changed files written."` within 15 seconds
      When "alice" attempts a `send_live` with `digest=<seen>` on `Website` of "site"
      Then the attempt aborts with `WaitingChangedError`
      And the website has had 0 commits from the CMS

    Scenario: While staging can't be updated, nothing goes live
      Given staging refuses the CMS's changes
      And "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "staging" eventually has `failed=true` within 15 seconds
      And as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `2` within 15 seconds
      When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
      And "alice" attempts a `send_live` with `digest=<seen>` on `Website` of "site"
      Then the attempt aborts with `NotOnStagingError`
      And the website has had 0 commits from the CMS

    Scenario: A post staging kept someone's edit to is held back from the live website
      Given someone edits "src/content/blog/sample-post.md" on staging outside the CMS
      When "alice" does an `edit` with `text={title: "A better title", summary: "Still a sample.", body: "Hello.", authorship: "human", byline: "Alice"}` on `Post` of "sample-post"
      And "alice" does a `publish_post` with `slug="sample-post"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "staging" eventually has `left_alone` of length `1` and `left_alone[0].slug="sample-post"` and `left_alone[0].reason="changed"` within 15 seconds
      And as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `1` within 15 seconds
      When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
      And "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `left_alone` of length `1` and `left_alone[0].reason="staging"` and `syncing=false` within 15 seconds
      And the website has "src/content/blog/sample-post.md" with "title: \"A sample post\""

  @wip
  Rule: The CMS never removes or overwrites a post file it didn't leave there
    A post file is the CMS's to change only while it reads exactly as
    the CMS last wrote it or took it in. Anything else is someone's work.

    Scenario: A post added to the website outside the CMS stays there
      Given someone adds "src/content/blog/by-hand.md" to the website outside the CMS
      And "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
      And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging updated: 2 changed files written."` within 15 seconds
      And as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `2` within 15 seconds
      When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
      And "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 2 changed files written. Left alone: 1 post the CMS doesn't have."` within 15 seconds
      And the website still has "src/content/blog/by-hand.md"
      And as "alice", `status` on the `Website` for "site" has `left_alone[0].slug="by-hand"` and `left_alone[0].reason="unknown"`

    Scenario: A post edited in the website's repository keeps that edit until an editor replaces it
      Given someone edits "src/content/blog/sample-post.md" on the website outside the CMS
      And "alice" does an `edit` with `text={title: "A better title", summary: "Still a sample.", body: "Hello.", authorship: "human", byline: "Alice"}` on `Post` of "sample-post"
      And "alice" does a `publish_post` with `slug="sample-post"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging updated: 1 changed file written."` within 15 seconds
      And as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `1` within 15 seconds
      When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
      And "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `left_alone` of length `1` and `left_alone[0].reason="changed"` within 15 seconds
      And the website has "src/content/blog/sample-post.md" with "edited by hand"
      Given as "alice", `status` on the `Website` for "site" has `left_alone[0].sha` saved as <their version>
      When "alice" does a `replace_file` with `path="src/content/blog/sample-post.md"` and `sha=<their version>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `1` and `left_alone` of length `0` within 15 seconds
      When "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `message="Website updated: 1 changed file written."` within 15 seconds
      And the website has "src/content/blog/sample-post.md" with "title: \"A better title\""

    Scenario: Unpublishing a post someone edited by hand leaves their version up
      Given someone edits "src/content/blog/sample-post.md" on the website outside the CMS
      And "alice" does an `unpublish_post` with `slug="sample-post"` on `Blog` of "mokira"
      Then as "alice", `status` on the `Website` for "staging" eventually has `message="Staging updated: 1 file taken out."` within 15 seconds
      And as "alice", `status` on the `Website` for "site" eventually has `waiting` of length `1` and `waiting[0].change="removed"` within 15 seconds
      When as "alice", `status` on the `Website` for "site" has `published_digest` saved as <seen>
      And "alice" does a `send_live` with `digest=<seen>` on `Website` of "site"
      Then as "alice", `status` on the `Website` for "site" eventually has `left_alone` of length `1` and `left_alone[0].reason="changed"` within 15 seconds
      And the website has "src/content/blog/sample-post.md" with "edited by hand"

  @wip
  Scenario: An editor sends a post live from the Website page
    Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello from Alice", authorship: "human"}` on `Blog` of "mokira"
    And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
    When "alice" opens the web app at "/website" in light mode
    Then "alice" eventually sees "Hello from Alice" in the "Waiting to go live" region in the web app within 15 seconds
    And "alice" eventually sees "Staging updated: 2 changed files written." in the web app within 15 seconds
    When "alice" clicks the "Send live" button in the web app
    Then "alice" eventually sees "Website updated: 2 changed files written." in the web app within 15 seconds
    And "alice" eventually sees "Nothing is waiting." in the "Waiting to go live" region in the web app within 15 seconds
    And the website has "src/content/blog/hello.md" with "Hello from Alice"

  @wip
  Scenario: A post's page says whether it's on the live website yet
    Given "alice" does a `new_post` with `slug="hello"` and `kind="how_to"` and `text={title: "Hello", authorship: "human"}` on `Blog` of "mokira"
    And "alice" does a `publish_post` with `slug="hello"` on `Blog` of "mokira"
    When "alice" opens the web app at "/posts/hello" in light mode
    Then "alice" eventually sees "Published · waiting to go live" in the web app within 15 seconds
    And "alice" sees "View on staging" in the web app
    And "alice" does not see "View on the website" in the web app
