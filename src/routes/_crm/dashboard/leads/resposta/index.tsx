import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const LeadResponsePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/LeadResponsePage")));

function RouteComponent() {
  return (
    <LeadResponsePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/leads/resposta/")({
  component: RouteComponent,
});
