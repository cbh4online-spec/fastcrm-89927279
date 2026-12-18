import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CustomerLifecyclePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CustomerLifecyclePage")));

function RouteComponent() {
  return (
    <CustomerLifecyclePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/lifecycle/")({
  component: RouteComponent,
});
