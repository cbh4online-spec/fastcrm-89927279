import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MetaPublicationsPage = lazy(() => import("@/pages/meta/MetaPublicationsPage"));

function RouteComponent() {
  return (
    <MetaPublicationsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/publicacoes/")({
  component: RouteComponent,
});
