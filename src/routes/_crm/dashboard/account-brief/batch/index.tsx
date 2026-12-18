import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefBatchOpsPage = lazy(() => import("@/pages/AccountBriefBatchOpsPage"));

function RouteComponent() {
  return (
    <AccountBriefBatchOpsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/batch/")({
  component: RouteComponent,
});
