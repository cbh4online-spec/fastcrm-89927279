import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const LeadDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/LeadDetail")));

function RouteComponent() {
  return (
    <LeadDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/leads/$id/")({
  component: RouteComponent,
});
