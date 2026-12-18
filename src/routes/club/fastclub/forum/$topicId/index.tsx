import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ForumTopicPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/community/ForumTopicPage")));

function RouteComponent() {
  return (
    <ForumTopicPage />
  );
}

export const Route = createFileRoute("/club/fastclub/forum/$topicId/")({
  component: RouteComponent,
});
