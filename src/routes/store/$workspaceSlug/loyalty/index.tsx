import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreLoyaltyPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreLoyaltyPage")));

function RouteComponent() {
  return (
    <StoreLoyaltyPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/loyalty/")({
  component: RouteComponent,
});
