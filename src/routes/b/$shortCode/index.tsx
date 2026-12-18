import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicBioShortLink = lazy(() => import("@/pages/PublicBioShortLink"));

function RouteComponent() {
  return (
    <PublicBioShortLink />
  );
}

export const Route = createFileRoute("/b/$shortCode/")({
  component: RouteComponent,
});
