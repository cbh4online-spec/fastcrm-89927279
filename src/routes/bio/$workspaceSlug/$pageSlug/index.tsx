import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicBioPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicBioPage")));

function RouteComponent() {
  return (
    <PublicBioPage />
  );
}

export const Route = createFileRoute("/bio/$workspaceSlug/$pageSlug/")({
  component: RouteComponent,
});
