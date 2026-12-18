import { createFileRoute } from "@tanstack/react-router";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

const PublicCommunityPage = lazy(() => import("@/pages/community/PublicCommunityPage"));

function RouteComponent() {
  return (
    <AuthProvider><PublicCommunityPage /></AuthProvider>
  );
}

export const Route = createFileRoute("/club/$slug/")({
  component: RouteComponent,
});
