import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MissaoSemanaPage = lazy(() => import("@/pages/fastclub/MissaoSemanaPage"));

function RouteComponent() {
  return (
    <MissaoSemanaPage />
  );
}

export const Route = createFileRoute("/club/fastclub/missao-semana/")({
  component: RouteComponent,
});
