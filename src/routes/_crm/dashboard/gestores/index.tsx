import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const GestoresPage = lazy(() => import("@/pages/dashboard/GestoresPage"));

function RouteComponent() {
  return (
    <GestoresPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/gestores/")({
  component: RouteComponent,
});
