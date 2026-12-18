import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ImplementacaoPage = lazy(() => import("@/pages/fastclub/ImplementacaoPage"));

function RouteComponent() {
  return (
    <ImplementacaoPage />
  );
}

export const Route = createFileRoute("/club/fastclub/implementacao/")({
  component: RouteComponent,
});
