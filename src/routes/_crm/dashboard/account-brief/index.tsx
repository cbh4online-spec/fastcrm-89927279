import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefDashboardPage = lazy(() => import("@/pages/AccountBriefDashboardPage"));

function RouteComponent() {
  return (
    <AccountBriefDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/")({
  component: RouteComponent,
});
