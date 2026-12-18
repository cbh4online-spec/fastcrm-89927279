import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const LedgerCenterPage = lazy(() => import("@/pages/LedgerCenterPage"));

function RouteComponent() {
  return (
    <LedgerCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ledger/")({
  component: RouteComponent,
});
