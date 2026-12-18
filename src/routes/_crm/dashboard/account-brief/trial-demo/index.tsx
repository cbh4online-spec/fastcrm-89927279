import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefTrialDemoPage = lazy(() => import("@/pages/AccountBriefTrialDemoPage"));

function RouteComponent() {
  return (
    <AccountBriefTrialDemoPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/trial-demo/")({
  component: RouteComponent,
});
