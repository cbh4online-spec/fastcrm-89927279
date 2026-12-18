import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CustomerAccountDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CustomerAccountDetailPage")));

function RouteComponent() {
  return (
    <CustomerAccountDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/customer-success/$id/")({
  component: RouteComponent,
});
