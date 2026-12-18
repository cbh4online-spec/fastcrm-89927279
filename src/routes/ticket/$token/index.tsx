import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicTicketPortalPage = lazy(() => import("@/pages/PublicTicketPortalPage"));

function RouteComponent() {
  return (
    <PublicTicketPortalPage />
  );
}

export const Route = createFileRoute("/ticket/$token/")({
  component: RouteComponent,
});
