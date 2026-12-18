import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CollectionsInboxPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/collections/pages/CollectionsInboxPage")));

function RouteComponent() {
  return (
    <CollectionsInboxPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/collections/")({
  component: RouteComponent,
});
