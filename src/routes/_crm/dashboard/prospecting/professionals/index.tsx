import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProfessionalProspecting = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProfessionalProspecting")));

function RouteComponent() {
  return (
    <ProfessionalProspecting />
  );
}

export const Route = createFileRoute("/_crm/dashboard/prospecting/professionals/")({
  component: RouteComponent,
});
