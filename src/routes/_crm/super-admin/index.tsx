import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SuperAdmin = lazy(() => import("@/pages/SuperAdmin"));

function RouteComponent() {
  return (
    <SuperAdmin />
  );
}

export const Route = createFileRoute("/_crm/super-admin/")({
  component: RouteComponent,
});
