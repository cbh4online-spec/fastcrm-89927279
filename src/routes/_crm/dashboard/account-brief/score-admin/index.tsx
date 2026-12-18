import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefScoreAdminPage = lazy(() => import("@/pages/AccountBriefScoreAdminPage"));

function RouteComponent() {
  return (
    <AccountBriefScoreAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/score-admin/")({
  component: RouteComponent,
});
