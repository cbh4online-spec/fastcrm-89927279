import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CreateOrderNotePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CreateOrderNotePage")));

function RouteComponent() {
  return (
    <CreateOrderNotePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/order-notes/create/")({
  component: RouteComponent,
});
