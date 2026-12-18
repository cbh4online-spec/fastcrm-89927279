import { createFileRoute } from "@tanstack/react-router";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

const PublicCommunityTopicPage = lazy(() => import("@/pages/community/PublicCommunityTopicPage"));

function RouteComponent() {
  return (
    <AuthProvider><PublicCommunityTopicPage /></AuthProvider>
  );
}

export const Route = createFileRoute("/club/$slug/topic/$topicId/")({
  component: RouteComponent,
});
