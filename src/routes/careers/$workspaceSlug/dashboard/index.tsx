import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PortalDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/public/PortalDashboardPage")));

function RouteComponent() {
  return (
    <PortalDashboardPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/dashboard/")({
  component: RouteComponent,
});
