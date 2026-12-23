import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RFQsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/RFQsPage")));

function RouteComponent() {
  return (
    <RFQsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/rfqs/")({
  component: RouteComponent,
});
