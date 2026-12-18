import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Marketing = lazy(() => import("@/pages/Marketing"));

function RouteComponent() {
  return (
    <Marketing />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketing/")({
  component: RouteComponent,
});
