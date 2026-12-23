import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PartnerDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/partner/PartnerDashboardPage")));

function RouteComponent() {
  return (
    <PartnerDashboardPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/dashboard/")({
  component: RouteComponent,
});
