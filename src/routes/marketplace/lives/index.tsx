import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const GlobalLivesDiscovery = lazy(() => import("@/pages/c2c/GlobalLivesDiscovery"));

function RouteComponent() {
  return (
    <GlobalLivesDiscovery />
  );
}

export const Route = createFileRoute("/marketplace/lives/")({
  component: RouteComponent,
});
