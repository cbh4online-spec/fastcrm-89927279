import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefAccountsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefAccountsPage")));

function RouteComponent() {
  return (
    <AccountBriefAccountsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/accounts/")({
  component: RouteComponent,
});
