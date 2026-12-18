import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientPortalSlidesAdminPage = lazy(() => import("@/pages/client/ClientPortalSlidesAdminPage"));

function RouteComponent() {
  return (
    <ClientPortalSlidesAdminPage />
  );
}

export const Route = createFileRoute("/client/admin/slides/")({
  component: RouteComponent,
});
