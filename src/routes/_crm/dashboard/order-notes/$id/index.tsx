import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const OrderNoteDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/OrderNoteDetailPage")));

function RouteComponent() {
  return (
    <OrderNoteDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/order-notes/$id/")({
  component: RouteComponent,
});
