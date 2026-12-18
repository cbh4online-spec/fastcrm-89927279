import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Packages = lazy(() => import("@/pages/Packages"));

function RouteComponent() {
  return (
    <Packages />
  );
}

export const Route = createFileRoute("/_crm/dashboard/packages/")({
  component: RouteComponent,
});
