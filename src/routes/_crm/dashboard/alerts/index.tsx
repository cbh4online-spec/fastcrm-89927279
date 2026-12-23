import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AlertsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AlertsPage")));

function RouteComponent() {
  return (
    <AlertsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/alerts/")({
  component: RouteComponent,
});
