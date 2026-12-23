import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const JobDetailPublicPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/public/JobDetailPublicPage")));

function RouteComponent() {
  return (
    <JobDetailPublicPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/$jobSlug/")({
  component: RouteComponent,
});
