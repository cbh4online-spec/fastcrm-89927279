import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const B2BPortalSettingsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/B2BPortalSettingsPage")));

function RouteComponent() {
  return (
    <B2BPortalSettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/b2b-config/")({
  component: RouteComponent,
});
