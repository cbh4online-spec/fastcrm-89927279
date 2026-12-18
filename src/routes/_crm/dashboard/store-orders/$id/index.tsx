import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreOrderDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StoreOrderDetailPage")));

function RouteComponent() {
  return (
    <StoreOrderDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-orders/$id/")({
  component: RouteComponent,
});
