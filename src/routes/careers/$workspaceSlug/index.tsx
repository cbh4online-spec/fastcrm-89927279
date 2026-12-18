import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CareersPage = lazy(() => import("@/pages/public/CareersPage"));

function RouteComponent() {
  return (
    <CareersPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/")({
  component: RouteComponent,
});
