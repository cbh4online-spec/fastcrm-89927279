import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicTicketPortalPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicTicketPortalPage")));

function RouteComponent() {
  return (
    <PublicTicketPortalPage />
  );
}

export const Route = createFileRoute("/ticket/$token/")({
  component: RouteComponent,
});
