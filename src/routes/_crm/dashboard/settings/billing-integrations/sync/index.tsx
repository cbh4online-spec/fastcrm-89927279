import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BillingSyncPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/settings/BillingSyncPage")));

function RouteComponent() {
  return (
    <BillingSyncPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/settings/billing-integrations/sync/")({
  component: RouteComponent,
});
