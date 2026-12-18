import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Marketplace = lazy(() => import("@/pages/Marketplace"));

function RouteComponent() {
  return (
    <Marketplace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/")({
  component: RouteComponent,
});
