import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefAnalysisPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefAnalysisPage")));

function RouteComponent() {
  return (
    <AccountBriefAnalysisPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/analysis/")({
  component: RouteComponent,
});
