import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CReferralCenter = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CReferralCenter")));

function RouteComponent() {
  return (
    <C2CReferralCenter />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/referrals/")({
  component: RouteComponent,
});
