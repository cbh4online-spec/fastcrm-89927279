import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefDashboardPage")));

function RouteComponent() {
  return (
    <AccountBriefDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/")({
  component: RouteComponent,
});
