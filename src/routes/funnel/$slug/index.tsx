import { createFileRoute } from "@tanstack/react-router";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

// Lazy-loaded pages (top-level public only)
const PublicFunnelPage = lazy(() => import("@/pages/PublicFunnelPage"));

function RouteComponent() {
  return (
    <AuthProvider><PublicFunnelPage /></AuthProvider>
  );
}

export const Route = createFileRoute("/funnel/$slug/")({
  component: RouteComponent,
});
