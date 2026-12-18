import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const KernelMonitorPage = lazy(() => import("@/pages/KernelMonitorPage"));

function RouteComponent() {
  return (
    <KernelMonitorPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/kernel/")({
  component: RouteComponent,
});
