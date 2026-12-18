import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const LedgerCenterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/LedgerCenterPage")));

function RouteComponent() {
  return (
    <LedgerCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ledger/")({
  component: RouteComponent,
});
