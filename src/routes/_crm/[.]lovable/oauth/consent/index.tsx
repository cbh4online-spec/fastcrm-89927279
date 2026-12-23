import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const OAuthConsentPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/OAuthConsentPage")));

function RouteComponent() {
  return (
    <OAuthConsentPage />
  );
}

export const Route = createFileRoute("/_crm/.lovable/oauth/consent/")({
  component: RouteComponent,
});
