import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefAlertsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefAlertsPage")));

function RouteComponent() {
  return (
    <AccountBriefAlertsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/alerts/")({
  component: RouteComponent,
});
