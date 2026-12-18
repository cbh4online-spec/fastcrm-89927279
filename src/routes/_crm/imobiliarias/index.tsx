import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const VerticalLandingPage = lazy(() => import("@/pages/VerticalLandingPage"));

function RouteComponent() {
  return (
    <VerticalLandingPage />
  );
}

export const Route = createFileRoute("/_crm/imobiliarias/")({
  component: RouteComponent,
});
