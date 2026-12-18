import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefSettingsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefSettingsPage")));

function RouteComponent() {
  return (
    <AccountBriefSettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/settings/")({
  component: RouteComponent,
});
