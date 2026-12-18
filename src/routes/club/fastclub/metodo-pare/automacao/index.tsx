import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AutomacaoParePage = lazy(() => import("@/pages/fastclub/metodo-pare/AutomacaoPage"));

function RouteComponent() {
  return (
    <AutomacaoParePage />
  );
}

export const Route = createFileRoute("/club/fastclub/metodo-pare/automacao/")({
  component: RouteComponent,
});
