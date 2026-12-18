import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SponsorsManagement = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/SponsorsManagement")));

function RouteComponent() {
  return (
    <SponsorsManagement />
  );
}

export const Route = createFileRoute("/_crm/dashboard/sponsors/")({
  component: RouteComponent,
});
