import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const FeedPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/FeedPage")));

function RouteComponent() {
  return (
    <FeedPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/feed/")({
  component: RouteComponent,
});
