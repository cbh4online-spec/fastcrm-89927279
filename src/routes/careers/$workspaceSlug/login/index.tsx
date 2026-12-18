import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PortalLoginPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/public/PortalLoginPage")));

function RouteComponent() {
  return (
    <PortalLoginPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/login/")({
  component: RouteComponent,
});
