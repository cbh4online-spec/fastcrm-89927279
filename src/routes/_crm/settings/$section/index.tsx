import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Settings = lazy(() => import("@/pages/Settings"));

function RouteComponent() {
  return (
    <Settings />
  );
}

export const Route = createFileRoute("/_crm/settings/$section/")({
  component: RouteComponent,
});
