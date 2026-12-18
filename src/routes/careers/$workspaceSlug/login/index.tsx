import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PortalLoginPage = lazy(() => import("@/pages/public/PortalLoginPage"));

function RouteComponent() {
  return (
    <PortalLoginPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/login/")({
  component: RouteComponent,
});
