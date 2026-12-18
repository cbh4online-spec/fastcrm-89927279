import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefAnalysisPage = lazy(() => import("@/pages/AccountBriefAnalysisPage"));

function RouteComponent() {
  return (
    <AccountBriefAnalysisPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/analysis/")({
  component: RouteComponent,
});
