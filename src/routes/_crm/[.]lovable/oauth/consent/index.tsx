import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const OAuthConsentPage = lazy(() => import("@/pages/OAuthConsentPage"));

function RouteComponent() {
  return (
    <OAuthConsentPage />
  );
}

export const Route = createFileRoute("/_crm/.lovable/oauth/consent/")({
  component: RouteComponent,
});
