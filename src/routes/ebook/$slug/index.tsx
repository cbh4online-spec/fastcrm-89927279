import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicEbookPage = lazy(() => import("@/pages/PublicEbookPage"));

function RouteComponent() {
  return (
    <PublicEbookPage />
  );
}

export const Route = createFileRoute("/ebook/$slug/")({
  component: RouteComponent,
});
