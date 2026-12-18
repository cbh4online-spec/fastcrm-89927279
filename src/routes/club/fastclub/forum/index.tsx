import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ForumPage = lazy(() => import("@/pages/community/ForumPage"));

function RouteComponent() {
  return (
    <ForumPage />
  );
}

export const Route = createFileRoute("/club/fastclub/forum/")({
  component: RouteComponent,
});
