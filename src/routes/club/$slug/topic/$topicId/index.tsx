import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

const PublicCommunityTopicPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/community/PublicCommunityTopicPage")));

function RouteComponent() {
  return (
    <AuthProvider><PublicCommunityTopicPage /></AuthProvider>
  );
}

export const Route = createFileRoute("/club/$slug/topic/$topicId/")({
  component: RouteComponent,
});
