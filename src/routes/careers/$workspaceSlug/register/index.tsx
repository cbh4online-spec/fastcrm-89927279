import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PortalRegisterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/public/PortalRegisterPage")));

function RouteComponent() {
  return (
    <PortalRegisterPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/register/")({
  component: RouteComponent,
});
