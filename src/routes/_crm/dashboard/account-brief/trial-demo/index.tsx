import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefTrialDemoPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefTrialDemoPage")));

function RouteComponent() {
  return (
    <AccountBriefTrialDemoPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/trial-demo/")({
  component: RouteComponent,
});
