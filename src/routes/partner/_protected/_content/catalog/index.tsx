import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PartnerCatalogPage = lazy(() => import("@/pages/partner/PartnerCatalogPage"));

function RouteComponent() {
  return (
    <PartnerCatalogPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/catalog/")({
  component: RouteComponent,
});
