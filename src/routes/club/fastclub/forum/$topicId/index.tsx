import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ForumTopicPage = lazy(() => import("@/pages/community/ForumTopicPage"));

function RouteComponent() {
  return (
    <ForumTopicPage />
  );
}

export const Route = createFileRoute("/club/fastclub/forum/$topicId/")({
  component: RouteComponent,
});
