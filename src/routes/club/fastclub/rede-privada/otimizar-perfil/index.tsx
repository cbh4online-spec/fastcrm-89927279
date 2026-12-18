import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const OtimizarPerfilPage = lazy(() => import("@/pages/fastclub/rede-privada/OtimizarPerfilPage"));

function RouteComponent() {
  return (
    <OtimizarPerfilPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/otimizar-perfil/")({
  component: RouteComponent,
});
