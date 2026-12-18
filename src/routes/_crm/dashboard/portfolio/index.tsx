import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PortfolioCenterPage = lazy(() => import("@/pages/PortfolioCenterPage"));

function RouteComponent() {
  return (
    <PortfolioCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/portfolio/")({
  component: RouteComponent,
});
