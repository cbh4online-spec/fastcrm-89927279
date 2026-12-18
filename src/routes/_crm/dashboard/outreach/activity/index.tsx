import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const OutreachActivityCenterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/outreach/pages/OutreachActivityCenterPage")));

function RouteComponent() {
  return (
    <OutreachActivityCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/outreach/activity/")({
  component: RouteComponent,
});
