import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PitchSharesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/PitchSharesPage")));

function RouteComponent() {
  return (
    <PitchSharesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/pitch/shares/")({
  component: RouteComponent,
});
