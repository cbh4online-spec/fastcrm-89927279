import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefAdminPage = lazy(() => import("@/pages/AccountBriefAdminPage"));

function RouteComponent() {
  return (
    <AccountBriefAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/admin/account-brief/")({
  component: RouteComponent,
});
