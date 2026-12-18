import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const DunningSequencesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/collections/pages/DunningSequencesPage")));

function RouteComponent() {
  return (
    <DunningSequencesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/collections/sequences/")({
  component: RouteComponent,
});
