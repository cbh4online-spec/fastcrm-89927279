import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefComparePage = lazy(() => import("@/pages/AccountBriefComparePage"));

function RouteComponent() {
  return (
    <AccountBriefComparePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/compare/")({
  component: RouteComponent,
});
