import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MemoryCenterPage = lazy(() => import("@/pages/MemoryCenterPage"));

function RouteComponent() {
  return (
    <MemoryCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/memory/")({
  component: RouteComponent,
});
