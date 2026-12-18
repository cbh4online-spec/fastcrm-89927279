import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CreditHistoryPage = lazy(() => import("@/pages/CreditHistoryPage"));

function RouteComponent() {
  return (
    <CreditHistoryPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/credits/")({
  component: RouteComponent,
});
