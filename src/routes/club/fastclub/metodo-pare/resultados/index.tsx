import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ResultadosParePage = lazy(() => import("@/pages/fastclub/metodo-pare/ResultadosParePage"));

function RouteComponent() {
  return (
    <ResultadosParePage />
  );
}

export const Route = createFileRoute("/club/fastclub/metodo-pare/resultados/")({
  component: RouteComponent,
});
