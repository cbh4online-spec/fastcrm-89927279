import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProposalTemplateBuilderPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProposalTemplateBuilderPage")));

function RouteComponent() {
  return (
    <ProposalTemplateBuilderPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/proposals/templates/$id/")({
  component: RouteComponent,
});
