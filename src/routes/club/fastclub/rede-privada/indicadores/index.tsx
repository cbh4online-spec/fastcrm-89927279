import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const IndicadoresPage = lazy(() => import("@/pages/fastclub/rede-privada/IndicadoresPage"));

function RouteComponent() {
  return (
    <IndicadoresPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/indicadores/")({
  component: RouteComponent,
});
