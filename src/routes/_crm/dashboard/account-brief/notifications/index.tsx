import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefNotificationsPage = lazy(() => import("@/pages/AccountBriefNotificationsPage"));

function RouteComponent() {
  return (
    <AccountBriefNotificationsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/notifications/")({
  component: RouteComponent,
});
