import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StartHerePage = lazy(() => import("@/pages/fastclub/StartHerePage"));

function RouteComponent() {
  return (
    <StartHerePage />
  );
}

export const Route = createFileRoute("/club/fastclub/start-here/")({
  component: RouteComponent,
});
