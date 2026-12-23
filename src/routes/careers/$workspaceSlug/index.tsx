import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CareersPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/public/CareersPage")));

function RouteComponent() {
  return (
    <CareersPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/")({
  component: RouteComponent,
});
