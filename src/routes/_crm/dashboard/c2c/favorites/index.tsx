import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CFavorites = lazy(() => import("@/pages/c2c/C2CFavorites"));

function RouteComponent() {
  return (
    <C2CFavorites />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/favorites/")({
  component: RouteComponent,
});
