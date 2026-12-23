import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const HotSeatsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/HotSeatsPage")));

function RouteComponent() {
  return (
    <HotSeatsPage />
  );
}

export const Route = createFileRoute("/club/fastclub/hot-seats/")({
  component: RouteComponent,
});
