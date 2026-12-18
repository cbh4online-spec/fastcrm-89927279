import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreOrderHistoryPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreOrderHistoryPage")));

function RouteComponent() {
  return (
    <StoreOrderHistoryPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/orders/")({
  component: RouteComponent,
});
