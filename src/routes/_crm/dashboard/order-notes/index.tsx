import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

// B2B admin pages
const OrderNotesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/OrderNotesPage")));

function RouteComponent() {
  return (
    <OrderNotesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/order-notes/")({
  component: RouteComponent,
});
