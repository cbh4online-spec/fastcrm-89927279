import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CommandCenter = lazy(() => import("@/pages/CommandCenter"));

function RouteComponent() {
  return (
    <CommandCenter />
  );
}

export const Route = createFileRoute("/_crm/dashboard/command-center/")({
  component: RouteComponent,
});
