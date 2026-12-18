import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Proposals = lazy(() => import("@/pages/Proposals"));

function RouteComponent() {
  return (
    <Proposals />
  );
}

export const Route = createFileRoute("/_crm/dashboard/proposals/")({
  component: RouteComponent,
});
