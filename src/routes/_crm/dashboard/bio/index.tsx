import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BioOS = lazy(() => import("@/pages/BioOS"));

function RouteComponent() {
  return (
    <BioOS />
  );
}

export const Route = createFileRoute("/_crm/dashboard/bio/")({
  component: RouteComponent,
});
