import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const InstallPage = lazy(() => import("@/pages/InstallPage"));

function RouteComponent() {
  return (
    <InstallPage />
  );
}

export const Route = createFileRoute("/install/")({
  component: RouteComponent,
});
