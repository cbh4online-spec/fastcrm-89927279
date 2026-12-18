import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EficienciaParePage = lazy(() => import("@/pages/fastclub/metodo-pare/EficienciaPage"));

function RouteComponent() {
  return (
    <EficienciaParePage />
  );
}

export const Route = createFileRoute("/club/fastclub/metodo-pare/eficiencia/")({
  component: RouteComponent,
});
