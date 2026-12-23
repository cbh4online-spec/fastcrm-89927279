import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefHealthPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefHealthPage")));

function RouteComponent() {
  return (
    <AccountBriefHealthPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/health/")({
  component: RouteComponent,
});
