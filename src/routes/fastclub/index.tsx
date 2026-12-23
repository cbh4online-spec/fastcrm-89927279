import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const FastClubLandingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/FastClubLandingPage")));

function RouteComponent() {
  return (
    <FastClubLandingPage />
  );
}

export const Route = createFileRoute("/fastclub/")({
  component: RouteComponent,
});
