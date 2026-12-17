import { createFileRoute, Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft } from "lucide-react";
import ProspectContactList from "@/components/ProspectContactList";
import { listProspectContacts } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/contacts")({
  head: () => ({ meta: [{ title: "Contacts — Business Dashboard" }] }),
  component: ContactsPage,
});

function ContactsPage() {
  const { user } = Route.useRouteContext();
  const load = useServerFn(listProspectContacts);
  const list = useInfiniteQuery({
    queryKey: ["prospect-contacts", user.id],
    queryFn: ({ pageParam }) => load({ data: { cursor: pageParam } }),
    initialPageParam: undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const contacts = list.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-9">
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft size={16}/> Dashboard</Link>
      <h1 className="mt-5 text-3xl font-black tracking-tight">Contacts</h1>
      <p className="mt-2 text-sm text-muted-foreground">This list stays in sync with your prospects. Text opens your device’s messaging app; nothing is sent automatically.</p>
      <section aria-label="Prospect contacts" className="mt-6 rounded-2xl border border-border bg-card text-card-foreground shadow-sm">
        {list.isPending && <p role="status" className="p-5 text-sm text-muted-foreground">Loading your contacts…</p>}
        {list.isError && !list.data && <p role="alert" className="p-5 text-sm">Could not load your contacts. <button type="button" className="font-semibold underline" onClick={() => list.refetch()}>Try again</button></p>}
        {list.data && !contacts.length && <p className="p-5 text-sm text-muted-foreground">No contacts yet. Add a prospect from your <Link to="/dashboard" hash="prospects" className="font-semibold underline">dashboard</Link>.</p>}
        {contacts.length > 0 && <ProspectContactList contacts={contacts} />}
        {list.hasNextPage && <div className="border-t border-border p-5">
          {list.isFetchNextPageError && <p role="alert" className="mb-2 text-sm">Could not load more contacts.</p>}
          <button type="button" className="rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-60" disabled={list.isFetching} onClick={() => list.fetchNextPage()}>{list.isFetchingNextPage ? "Loading…" : list.isFetchNextPageError ? "Try again" : "Load more contacts"}</button>
        </div>}
      </section>
    </main>
  );
}