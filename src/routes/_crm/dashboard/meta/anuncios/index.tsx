import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MetaAdsPage = lazy(() => import("@/pages/meta/MetaAdsPage"));

function RouteComponent() {
  return (
    <MetaAdsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/anuncios/")({
  component: RouteComponent,
});
