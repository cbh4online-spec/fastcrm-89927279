import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RedePrivadaPage = lazy(() => import("@/pages/fastclub/RedePrivadaPage"));

function RouteComponent() {
  return (
    <RedePrivadaPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/")({
  component: RouteComponent,
});
