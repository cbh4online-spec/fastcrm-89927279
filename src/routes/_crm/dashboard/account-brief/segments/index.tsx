import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefSegmentsPage = lazy(() => import("@/pages/AccountBriefSegmentsPage"));

function RouteComponent() {
  return (
    <AccountBriefSegmentsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/segments/")({
  component: RouteComponent,
});
