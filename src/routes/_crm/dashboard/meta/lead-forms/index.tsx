import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MetaLeadFormsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/meta/MetaLeadFormsPage")));

function RouteComponent() {
  return (
    <MetaLeadFormsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/lead-forms/")({
  component: RouteComponent,
});
