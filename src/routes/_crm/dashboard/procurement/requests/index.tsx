import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PurchaseRequestsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/PurchaseRequestsPage")));

function RouteComponent() {
  return (
    <PurchaseRequestsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/requests/")({
  component: RouteComponent,
});
