import { createFileRoute } from "@tanstack/react-router";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

const C2CSponsorPortal = lazy(() => import("@/pages/c2c/C2CSponsorPortal"));

function RouteComponent() {
  return (
    <AuthProvider><C2CSponsorPortal /></AuthProvider>
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/sponsor/")({
  component: RouteComponent,
});
