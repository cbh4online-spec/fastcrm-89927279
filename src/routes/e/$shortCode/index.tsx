import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicEbookShortLink = lazy(() => import("@/pages/PublicEbookShortLink"));

function RouteComponent() {
  return (
    <PublicEbookShortLink />
  );
}

export const Route = createFileRoute("/e/$shortCode/")({
  component: RouteComponent,
});
