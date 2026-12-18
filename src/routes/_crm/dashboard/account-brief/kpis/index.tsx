import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefKPIsPage = lazy(() => import("@/pages/AccountBriefKPIsPage"));

function RouteComponent() {
  return (
    <AccountBriefKPIsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/kpis/")({
  component: RouteComponent,
});
