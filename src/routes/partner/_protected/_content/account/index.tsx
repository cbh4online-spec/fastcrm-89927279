import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PartnerAccountPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/partner/PartnerAccountPage")));

function RouteComponent() {
  return (
    <PartnerAccountPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/account/")({
  component: RouteComponent,
});
