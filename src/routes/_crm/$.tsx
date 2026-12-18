import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const NotFound = lazy(() => import("@/pages/NotFound"));

function RouteComponent() {
  return (
    <NotFound />
  );
}

export const Route = createFileRoute("/_crm/$")({
  component: RouteComponent,
});
