import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefAlertsPage = lazy(() => import("@/pages/AccountBriefAlertsPage"));

function RouteComponent() {
  return (
    <AccountBriefAlertsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/alerts/")({
  component: RouteComponent,
});
