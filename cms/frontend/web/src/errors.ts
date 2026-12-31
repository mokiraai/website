// A typed backend error, as the words an editor reads. The backend
// already refused the action; this only says why.
export function friendlyError(aborted: {
  error: { type: string } & Record<string, unknown>;
  message: string;
}): string {
  switch (aborted.error.type) {
    case "NothingToPublishError":
      return "Nothing to publish: the draft matches what's published.";
    case "AddressTakenError":
      return `Another post already has the address "${String(aborted.error.slug)}".`;
    case "InvalidAddressError":
      return "An address is lower-case letters, digits and single hyphens, like my-first-post.";
    case "InvalidKindError":
      return "Choose How-to or Perspective.";
    case "InvalidPublishDateError":
      return "A publish date is today or a day before it.";
    case "NoSuchPostError":
      return `There is no post at "${String(aborted.error.slug)}".`;
    case "NotPublishedError":
      return "That post isn't published.";
    case "MissingBylineError": {
      const missing = (aborted.error.missing as string[] | undefined) ?? [];
      const what = missing
        .map((m) => (m === "owner" ? "an owner" : m === "authorship" ? "an authorship label" : m === "author" ? "an author" : m))
        .join(" and ");
      return `It can't be published without ${what}.`;
    }
    case "StillPublishedError":
      return "That post is published. Unpublish it first, then delete it.";
    case "NotOnTeamError":
      return `${String(aborted.error.email)} isn't on the team, so they can't own a post.`;
    case "InvalidAuthorshipError":
      return "Choose Human written, Human and AI written, or AI written.";
    case "AlreadySyncingError":
      return "An update is under way already.";
    case "NoWebsiteError":
      return "No live website is connected.";
    case "NotOnStagingError":
      return "Staging doesn't have everything published yet. Wait for its update, read it there, then send it live.";
    case "WaitingChangedError":
      return "Something was just published, so the list has changed. Look it over, then send it live.";
    case "NotLeftAloneError":
      return "That file has changed again since. Update, then look again.";
    case "UseSendLiveError":
      return "Use Send live to update the live website.";
    case "PermissionDenied":
      return "Only the Mokira team can do that.";
    case "Unauthenticated":
      return "Sign in to do that.";
    default:
      return aborted.message || "Something went wrong.";
  }
}
