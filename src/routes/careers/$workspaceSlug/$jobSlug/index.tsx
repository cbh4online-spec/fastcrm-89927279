import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const JobDetailPublicPage = lazy(() => import("@/pages/public/JobDetailPublicPage"));

function RouteComponent() {
  return (
    <JobDetailPublicPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/$jobSlug/")({
  component: RouteComponent,
});
