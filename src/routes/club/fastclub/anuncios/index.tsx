import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AnunciosPage = lazy(() => import("@/pages/fastclub/AnunciosPage"));

function RouteComponent() {
  return (
    <AnunciosPage />
  );
}

export const Route = createFileRoute("/club/fastclub/anuncios/")({
  component: RouteComponent,
});
