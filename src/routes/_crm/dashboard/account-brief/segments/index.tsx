import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefSegmentsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefSegmentsPage")));

function RouteComponent() {
  return (
    <AccountBriefSegmentsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/segments/")({
  component: RouteComponent,
});
