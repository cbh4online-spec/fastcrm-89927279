import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CLivestreams = lazy(() => import("@/pages/c2c/C2CLivestreams"));

function RouteComponent() {
  return (
    <C2CLivestreams />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/lives/")({
  component: RouteComponent,
});
