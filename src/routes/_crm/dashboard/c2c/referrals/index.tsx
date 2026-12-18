import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CReferralCenter = lazy(() => import("@/pages/c2c/C2CReferralCenter"));

function RouteComponent() {
  return (
    <C2CReferralCenter />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/referrals/")({
  component: RouteComponent,
});
