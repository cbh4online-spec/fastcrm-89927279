import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BackgroundJobsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/BackgroundJobsPage")));

function RouteComponent() {
  return (
    <BackgroundJobsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/background-jobs/")({
  component: RouteComponent,
});
