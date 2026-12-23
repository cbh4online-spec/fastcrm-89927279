import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefScoreAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefScoreAdminPage")));

function RouteComponent() {
  return (
    <AccountBriefScoreAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/score-admin/")({
  component: RouteComponent,
});
