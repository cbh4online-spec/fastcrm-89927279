import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreReferralPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreReferralPage")));

function RouteComponent() {
  return (
    <StoreReferralPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/referrals/")({
  component: RouteComponent,
});
