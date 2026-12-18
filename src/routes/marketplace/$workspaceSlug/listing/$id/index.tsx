import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CPublicListingDetail = lazy(() => import("@/pages/c2c/C2CPublicListingDetail"));

function RouteComponent() {
  return (
    <C2CPublicListingDetail />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/listing/$id/")({
  component: RouteComponent,
});
