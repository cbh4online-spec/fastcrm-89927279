import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ConversionHub = lazy(() => import("@/pages/ConversionHub"));

function RouteComponent() {
  return (
    <ConversionHub />
  );
}

export const Route = createFileRoute("/_crm/dashboard/conversion/")({
  component: RouteComponent,
});
