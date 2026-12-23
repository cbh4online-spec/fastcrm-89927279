import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PitchPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/PitchPage")));

function RouteComponent() {
  return (
    <PitchPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/pitch/")({
  component: RouteComponent,
});
