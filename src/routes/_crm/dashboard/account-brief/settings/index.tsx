import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefSettingsPage = lazy(() => import("@/pages/AccountBriefSettingsPage"));

function RouteComponent() {
  return (
    <AccountBriefSettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/settings/")({
  component: RouteComponent,
});
