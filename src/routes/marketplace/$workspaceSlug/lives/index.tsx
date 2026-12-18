import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CPublicLivesGallery = lazy(() => import("@/pages/c2c/C2CPublicLivesGallery"));

function RouteComponent() {
  return (
    <C2CPublicLivesGallery />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/lives/")({
  component: RouteComponent,
});
