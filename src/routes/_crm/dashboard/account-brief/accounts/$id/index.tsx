import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefAccountDetailPage = lazy(() => import("@/pages/AccountBriefAccountDetailPage"));

function RouteComponent() {
  return (
    <AccountBriefAccountDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/accounts/$id/")({
  component: RouteComponent,
});
