import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

// Store admin pages (dashboard)
const StoreOrdersPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StoreOrdersPage")));

function RouteComponent() {
  return (
    <StoreOrdersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-orders/")({
  component: RouteComponent,
});
