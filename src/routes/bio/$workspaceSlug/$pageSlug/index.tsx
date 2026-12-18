import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicBioPage = lazy(() => import("@/pages/PublicBioPage"));

function RouteComponent() {
  return (
    <PublicBioPage />
  );
}

export const Route = createFileRoute("/bio/$workspaceSlug/$pageSlug/")({
  component: RouteComponent,
});
