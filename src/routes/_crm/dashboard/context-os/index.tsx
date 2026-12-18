import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ContextOSPage = lazy(() => import("@/pages/ContextOSPage"));

function RouteComponent() {
  return (
    <ContextOSPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/context-os/")({
  component: RouteComponent,
});
