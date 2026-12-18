import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const LaboratorioPage = lazy(() => import("@/pages/fastclub/LaboratorioPage"));

function RouteComponent() {
  return (
    <LaboratorioPage />
  );
}

export const Route = createFileRoute("/club/fastclub/laboratorio/")({
  component: RouteComponent,
});
