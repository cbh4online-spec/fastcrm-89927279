import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BuilderPublicPage = lazy(() => import("@/pages/builder/BuilderPublicPage"));

function RouteComponent() {
  return (
    <BuilderPublicPage />
  );
}

export const Route = createFileRoute("/p/$slug/")({
  component: RouteComponent,
});
