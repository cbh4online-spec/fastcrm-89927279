import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PlaneamentoParePage = lazy(() => import("@/pages/fastclub/metodo-pare/PlaneamentoPage"));

function RouteComponent() {
  return (
    <PlaneamentoParePage />
  );
}

export const Route = createFileRoute("/club/fastclub/metodo-pare/planeamento/")({
  component: RouteComponent,
});
