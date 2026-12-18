import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefKPIsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefKPIsPage")));

function RouteComponent() {
  return (
    <AccountBriefKPIsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/kpis/")({
  component: RouteComponent,
});
