import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefHealthPage = lazy(() => import("@/pages/AccountBriefHealthPage"));

function RouteComponent() {
  return (
    <AccountBriefHealthPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/health/")({
  component: RouteComponent,
});
