import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AffiliatePublicPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/public/AffiliatePublicPage")));

function RouteComponent() {
  return (
    <AffiliatePublicPage />
  );
}

export const Route = createFileRoute("/_crm/affiliates/")({
  component: RouteComponent,
});
