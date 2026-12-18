import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Groups = lazy(() => import("@/pages/Groups"));

function RouteComponent() {
  return (
    <Groups />
  );
}

export const Route = createFileRoute("/_crm/dashboard/groups/")({
  component: RouteComponent,
});
