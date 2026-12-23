import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CustomerSuccessPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CustomerSuccessPage")));

function RouteComponent() {
  return (
    <CustomerSuccessPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/customer-success/")({
  component: RouteComponent,
});
