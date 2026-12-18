import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefAdminPage")));

function RouteComponent() {
  return (
    <AccountBriefAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/admin/account-brief/")({
  component: RouteComponent,
});
