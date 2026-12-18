import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const DesafioPage = lazy(() => import("@/pages/fastclub/DesafioPage"));

function RouteComponent() {
  return (
    <DesafioPage />
  );
}

export const Route = createFileRoute("/club/fastclub/desafio-7-dias/")({
  component: RouteComponent,
});
