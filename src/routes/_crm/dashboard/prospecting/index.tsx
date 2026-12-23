import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProspectingHub = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProspectingHub")));

function RouteComponent() {
  return (
    <ProspectingHub />
  );
}

export const Route = createFileRoute("/_crm/dashboard/prospecting/")({
  component: RouteComponent,
});
