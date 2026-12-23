import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const LoyaltyPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/community/LoyaltyPage")));

function RouteComponent() {
  return (
    <LoyaltyPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rewards/")({
  component: RouteComponent,
});
