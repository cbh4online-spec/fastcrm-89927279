import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const UnsubscribePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/UnsubscribePage")));

function RouteComponent() {
  return (
    <UnsubscribePage />
  );
}

export const Route = createFileRoute("/_crm/unsubscribe/")({
  component: RouteComponent,
});
