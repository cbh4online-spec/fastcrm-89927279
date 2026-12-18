import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CasosPraticosPage = lazy(() => import("@/pages/fastclub/demos/CasosPraticosPage"));

function RouteComponent() {
  return (
    <CasosPraticosPage />
  );
}

export const Route = createFileRoute("/club/fastclub/demos/casos-praticos/")({
  component: RouteComponent,
});
