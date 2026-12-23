import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const DemosPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/DemosPage")));

function RouteComponent() {
  return (
    <DemosPage />
  );
}

export const Route = createFileRoute("/club/fastclub/demos/")({
  component: RouteComponent,
});
