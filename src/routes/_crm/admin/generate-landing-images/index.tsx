import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const GenerateLandingImages = lazy(() => import("@/pages/GenerateLandingImages"));

function RouteComponent() {
  return (
    <GenerateLandingImages />
  );
}

export const Route = createFileRoute("/_crm/admin/generate-landing-images/")({
  component: RouteComponent,
});
