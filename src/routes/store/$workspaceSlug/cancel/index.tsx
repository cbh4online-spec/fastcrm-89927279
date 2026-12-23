import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreCancelPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreCancelPage")));

function RouteComponent() {
  return (
    <StoreCancelPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/cancel/")({
  component: RouteComponent,
});
