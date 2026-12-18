import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AtualizacoesPage = lazy(() => import("@/pages/fastclub/AtualizacoesPage"));

function RouteComponent() {
  return (
    <AtualizacoesPage />
  );
}

export const Route = createFileRoute("/club/fastclub/atualizacoes/")({
  component: RouteComponent,
});
