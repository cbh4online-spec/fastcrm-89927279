import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const FastClubApplicationsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/FastClubApplicationsPage")));

function RouteComponent() {
  return (
    <FastClubApplicationsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/fastclub/candidaturas/")({
  component: RouteComponent,
});
