import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicLandingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicLandingPage")));

function RouteComponent() {
  return (
    <PublicLandingPage />
  );
}

export const Route = createFileRoute("/_crm/p/$workspaceSlug/$pageSlug/")({
  component: RouteComponent,
});
