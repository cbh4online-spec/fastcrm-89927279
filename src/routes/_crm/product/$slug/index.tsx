import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicProductSheet = lazy(() => import("@/pages/PublicProductSheet"));

function RouteComponent() {
  return (
    <PublicProductSheet />
  );
}

export const Route = createFileRoute("/_crm/product/$slug/")({
  component: RouteComponent,
});
