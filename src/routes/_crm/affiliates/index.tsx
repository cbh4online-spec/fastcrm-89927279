import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AffiliatePublicPage = lazy(() => import("@/pages/public/AffiliatePublicPage"));

function RouteComponent() {
  return (
    <AffiliatePublicPage />
  );
}

export const Route = createFileRoute("/_crm/affiliates/")({
  component: RouteComponent,
});
