import { createFileRoute } from "@tanstack/react-router";
import { preloadedLazy } from "@/lib/preloadedLazy";
import { ssrPageStub } from "@/lib/ssr-page-stub";

const Inbox = preloadedLazy(() =>
  import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Inbox"),
);

function RouteComponent() {
  return <Inbox />;
}

export const Route = createFileRoute("/_crm/dashboard/inbox/")({
  component: RouteComponent,
});
