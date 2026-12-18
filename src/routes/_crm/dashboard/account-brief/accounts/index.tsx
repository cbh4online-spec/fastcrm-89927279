import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefAccountsPage = lazy(() => import("@/pages/AccountBriefAccountsPage"));

function RouteComponent() {
  return (
    <AccountBriefAccountsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/accounts/")({
  component: RouteComponent,
});
