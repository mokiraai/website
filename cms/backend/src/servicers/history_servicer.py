"""The CMS's history: each post's own (`PostHistory`) and every change
across the blog (`Activity`).

Every change is recorded by the transaction that makes it, through
`history.record`, so a change and its entry are kept together or not
at all. The history says what changed (the fields, the sections, the
new owner), never the text itself. One person's saves to one piece within 30 minutes merge into
one "edited" entry, since the editing page saves as the editor leaves
each field.
"""

from datetime import datetime, timedelta, timezone
from uuid import uuid4

from access import is_editor
from publishing import page_limit
from reboot.aio.auth.authorizers import allow_if, is_app_internal
from reboot.aio.contexts import ReaderContext, TransactionContext, WriterContext
from reboot.std.collections.ordered_map.v1.ordered_map import OrderedMap
from mokira.v1.cms import HistoryEntry
from mokira.v1.cms_rbt import Activity, PostHistory

ACTIVITY_ID = "mokira"

EDITED = "edited"

# How long one person's saves to one piece stay one entry.
MERGE_WINDOW = timedelta(minutes=30)


def _moment(iso: str) -> datetime | None:
    try:
        return datetime.fromisoformat(iso)
    except ValueError:
        return None


def without_version(entry: HistoryEntry) -> HistoryEntry:
    """An entry as the history keeps it: a copy of its own."""
    return entry.model_copy(deep=True)


def merged_fields(before: str, after: str) -> str:
    """The fields of two edits, each once, in the order first changed."""
    fields: list[str] = []
    for part in [*before.split(", "), *after.split(", ")]:
        if part and part not in fields:
            fields.append(part)
    return ", ".join(fields)


class PostHistoryServicer(PostHistory.Servicer):

    def authorizer(self):
        app_only = allow_if(all=[is_app_internal])
        return PostHistory.Authorizer(
            add=app_only,
            append=app_only,
            clear=app_only,
            entries=app_only,
        )

    async def add(
        self,
        context: WriterContext,
        request: PostHistory.AddRequest,
    ) -> PostHistory.AddResponse:
        entry = without_version(request.entry or HistoryEntry())
        if context.constructor:
            self.state.entries = [entry]
        else:
            self.state.entries.append(entry)
        return PostHistory.AddResponse(entry=entry)

    async def append(
        self,
        context: WriterContext,
        request: PostHistory.AppendRequest,
    ) -> PostHistory.AppendResponse:
        entry = without_version(request.entry or HistoryEntry())
        entries = self.state.entries
        last = entries[-1] if entries else None
        if (
            entry.action == EDITED and last is not None and
            last.action == EDITED and last.who == entry.who
        ):
            then, now = _moment(last.at), _moment(entry.at)
            if then is not None and now is not None and (
                now - then <= MERGE_WINDOW
            ):
                last.detail = merged_fields(last.detail, entry.detail)
                last.at = entry.at
                last.title = entry.title
                return PostHistory.AppendResponse(entry=last)
        entries.append(entry)
        return PostHistory.AppendResponse(entry=entry)

    async def clear(
        self,
        context: WriterContext,
    ) -> None:
        self.state.entries = []

    async def entries(
        self,
        context: ReaderContext,
    ) -> PostHistory.EntriesResponse:
        return PostHistory.EntriesResponse(
            entries=[
                without_version(entry)
                for entry in reversed(self.state.entries)
            ]
        )


class ActivityServicer(Activity.Servicer):

    def authorizer(self):
        app_only = allow_if(all=[is_app_internal])
        editors = allow_if(all=[is_editor])
        return Activity.Authorizer(
            create=app_only,
            record=app_only,
            forget=app_only,
            history=editors,
            recent=editors,
        )

    async def create(
        self,
        context: TransactionContext,
    ) -> None:
        if not context.constructor:
            return
        self.state.log_id = str(uuid4())
        # Read before anything is in it, so constructed now.
        await OrderedMap.ref(self.state.log_id).create(context)

    async def record(
        self,
        context: TransactionContext,
        request: Activity.RecordRequest,
    ) -> None:
        entry = without_version(request.entry or HistoryEntry())
        when = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ")
        entry.log_key = f"{when}|{uuid4().hex[:8]}"
        if entry.subject in self.state.subjects:
            added = await PostHistory.ref(entry.subject).append(
                context,
                entry=entry,
            )
            kept = added.entry or entry
        else:
            _, started = await PostHistory.add(
                context,
                entry.subject,
                entry=entry,
            )
            kept = started.entry or entry
            self.state.subjects.append(entry.subject)
        logged = without_version(kept)
        await OrderedMap.ref(self.state.log_id).insert(
            context,
            key=kept.log_key,
            bytes=logged.model_dump_json().encode(),
        )

    async def forget(
        self,
        context: TransactionContext,
        request: Activity.ForgetRequest,
    ) -> None:
        if request.subject not in self.state.subjects:
            return
        # The post's own history goes; the log across the blog keeps its
        # entries. The subject stays known: its history's state is still
        # there, emptied, and a new post at the address adds to it.
        await PostHistory.ref(request.subject).clear(context)

    async def history(
        self,
        context: ReaderContext,
        request: Activity.HistoryRequest,
    ) -> Activity.HistoryResponse:
        if request.subject not in self.state.subjects:
            return Activity.HistoryResponse()
        found = await PostHistory.ref(request.subject).entries(context)
        return Activity.HistoryResponse(entries=found.entries)

    async def recent(
        self,
        context: ReaderContext,
        request: Activity.RecentRequest,
    ) -> Activity.RecentResponse:
        limit = page_limit(request.limit)
        log = OrderedMap.ref(self.state.log_id)
        if request.start_key == "":
            page = await log.reverse_range(context, limit=limit + 1)
        else:
            page = await log.reverse_range(
                context,
                start_key=request.start_key,
                limit=limit + 1,
            )
        found = list(page.entries)
        return Activity.RecentResponse(
            entries=[
                without_version(HistoryEntry.model_validate_json(item.bytes))
                for item in found[:limit]
            ],
            next_key=found[limit].key if len(found) > limit else "",
        )
