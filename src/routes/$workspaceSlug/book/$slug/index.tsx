import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicBookingPage = lazy(() => import("@/pages/PublicBookingPage"));

function RouteComponent() {
  return (
    <PublicBookingPage />
  );
}

export const Route = createFileRoute("/$workspaceSlug/book/$slug/")({
  component: RouteComponent,
});
