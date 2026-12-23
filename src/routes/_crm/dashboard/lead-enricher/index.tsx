import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const LeadEnricher = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/LeadEnricher")));

function RouteComponent() {
  return (
    <LeadEnricher />
  );
}

export const Route = createFileRoute("/_crm/dashboard/lead-enricher/")({
  component: RouteComponent,
});
