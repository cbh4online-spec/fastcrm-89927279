import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefBatchOpsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefBatchOpsPage")));

function RouteComponent() {
  return (
    <AccountBriefBatchOpsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/batch/")({
  component: RouteComponent,
});
