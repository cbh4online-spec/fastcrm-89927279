import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EstrategiasPage = lazy(() => import("@/pages/fastclub/rede-privada/EstrategiasPage"));

function RouteComponent() {
  return (
    <EstrategiasPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/estrategias/")({
  component: RouteComponent,
});
