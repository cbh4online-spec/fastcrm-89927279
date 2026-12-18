import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MetodoParePage = lazy(() => import("@/pages/fastclub/MetodoParePage"));

function RouteComponent() {
  return (
    <MetodoParePage />
  );
}

export const Route = createFileRoute("/club/fastclub/metodo-pare/")({
  component: RouteComponent,
});
