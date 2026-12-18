import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PartnerAccountPage = lazy(() => import("@/pages/partner/PartnerAccountPage"));

function RouteComponent() {
  return (
    <PartnerAccountPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/account/")({
  component: RouteComponent,
});
