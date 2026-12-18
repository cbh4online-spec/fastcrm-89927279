import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BillingPlansAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/admin/BillingPlansAdminPage")));

function RouteComponent() {
  return (
    <BillingPlansAdminPage />
  );
}

export const Route = createFileRoute("/_crm/admin/billing-plans/")({
  component: RouteComponent,
});
