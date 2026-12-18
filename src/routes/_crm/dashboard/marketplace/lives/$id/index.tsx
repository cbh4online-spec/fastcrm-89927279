import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CLivestreamViewer = lazy(() => import("@/pages/c2c/C2CLivestreamViewer"));

function RouteComponent() {
  return (
    <C2CLivestreamViewer />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/lives/$id/")({
  component: RouteComponent,
});
