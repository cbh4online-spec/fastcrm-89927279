import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const FastClubApplyPage = lazy(() => import("@/pages/fastclub/FastClubApplyPage"));

function RouteComponent() {
  return (
    <FastClubApplyPage />
  );
}

export const Route = createFileRoute("/club/fastclub_/apply/")({
  component: RouteComponent,
});
