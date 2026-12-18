import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PortalRegisterPage = lazy(() => import("@/pages/public/PortalRegisterPage"));

function RouteComponent() {
  return (
    <PortalRegisterPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/register/")({
  component: RouteComponent,
});
