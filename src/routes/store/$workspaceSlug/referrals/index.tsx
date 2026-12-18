import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreReferralPage = lazy(() => import("@/pages/store/StoreReferralPage"));

function RouteComponent() {
  return (
    <StoreReferralPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/referrals/")({
  component: RouteComponent,
});
