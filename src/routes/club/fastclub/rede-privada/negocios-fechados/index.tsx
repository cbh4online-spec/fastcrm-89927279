import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const NegociosFechadosPage = lazy(() => import("@/pages/fastclub/rede-privada/NegociosFechadosPage"));

function RouteComponent() {
  return (
    <NegociosFechadosPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/negocios-fechados/")({
  component: RouteComponent,
});
