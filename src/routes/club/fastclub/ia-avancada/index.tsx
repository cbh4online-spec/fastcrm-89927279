import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const IAAvancadaPage = lazy(() => import("@/pages/fastclub/IAAvancadaPage"));

function RouteComponent() {
  return (
    <IAAvancadaPage />
  );
}

export const Route = createFileRoute("/club/fastclub/ia-avancada/")({
  component: RouteComponent,
});
