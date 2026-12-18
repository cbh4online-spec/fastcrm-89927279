import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const FeedPage = lazy(() => import("@/pages/FeedPage"));

function RouteComponent() {
  return (
    <FeedPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/feed/")({
  component: RouteComponent,
});
