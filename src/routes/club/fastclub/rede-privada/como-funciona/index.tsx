import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ComoFuncionaPage = lazy(() => import("@/pages/fastclub/rede-privada/ComoFuncionaPage"));

function RouteComponent() {
  return (
    <ComoFuncionaPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/como-funciona/")({
  component: RouteComponent,
});
