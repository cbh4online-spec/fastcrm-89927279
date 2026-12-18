import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Sequences = lazy(() => import("@/pages/Sequences"));

function RouteComponent() {
  return (
    <Sequences />
  );
}

export const Route = createFileRoute("/_crm/dashboard/sequences/")({
  component: RouteComponent,
});
