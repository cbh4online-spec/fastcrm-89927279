import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const FastClubPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/community/FastClubPage")));

function RouteComponent() {
  return (
    <FastClubPage />
  );
}

export const Route = createFileRoute("/club/fastclub/")({
  component: RouteComponent,
});
