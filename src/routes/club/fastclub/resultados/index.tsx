import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ResultadosPage = lazy(() => import("@/pages/fastclub/ResultadosPage"));

function RouteComponent() {
  return (
    <ResultadosPage />
  );
}

export const Route = createFileRoute("/club/fastclub/resultados/")({
  component: RouteComponent,
});
