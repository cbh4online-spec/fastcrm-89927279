import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StaticLandingRedirect = lazy(() => import("@/pages/StaticLandingRedirect"));

function RouteComponent() {
  return (
    <StaticLandingRedirect />
  );
}

export const Route = createFileRoute("/a-quem-ligar/")({
  component: RouteComponent,
});
