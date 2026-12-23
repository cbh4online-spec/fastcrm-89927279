import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefAccountDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefAccountDetailPage")));

function RouteComponent() {
  return (
    <AccountBriefAccountDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/accounts/$id/")({
  component: RouteComponent,
});
