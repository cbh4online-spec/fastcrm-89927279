import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const LoyaltyPage = lazy(() => import("@/pages/community/LoyaltyPage"));

function RouteComponent() {
  return (
    <LoyaltyPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rewards/")({
  component: RouteComponent,
});
