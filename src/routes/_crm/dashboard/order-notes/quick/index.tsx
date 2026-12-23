import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const QuickOrderPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/QuickOrderPage")));

function RouteComponent() {
  return (
    <QuickOrderPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/order-notes/quick/")({
  component: RouteComponent,
});
