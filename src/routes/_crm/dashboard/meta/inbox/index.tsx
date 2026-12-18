import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MetaInboxRedirect = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/meta/MetaInboxRedirect")));

function RouteComponent() {
  return (
    <MetaInboxRedirect />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/inbox/")({
  component: RouteComponent,
});
