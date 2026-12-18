import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const DemonstracoesPage = lazy(() => import("@/pages/fastclub/demos/DemonstracoesPage"));

function RouteComponent() {
  return (
    <DemonstracoesPage />
  );
}

export const Route = createFileRoute("/club/fastclub/demos/demonstracoes/")({
  component: RouteComponent,
});
