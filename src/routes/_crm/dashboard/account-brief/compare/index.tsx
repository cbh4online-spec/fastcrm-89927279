import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefComparePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefComparePage")));

function RouteComponent() {
  return (
    <AccountBriefComparePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/compare/")({
  component: RouteComponent,
});
