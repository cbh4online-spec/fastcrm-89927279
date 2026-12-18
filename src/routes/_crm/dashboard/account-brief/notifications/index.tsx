import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefNotificationsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefNotificationsPage")));

function RouteComponent() {
  return (
    <AccountBriefNotificationsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/notifications/")({
  component: RouteComponent,
});
