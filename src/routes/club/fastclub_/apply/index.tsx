import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const FastClubApplyPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/FastClubApplyPage")));

function RouteComponent() {
  return (
    <FastClubApplyPage />
  );
}

export const Route = createFileRoute("/club/fastclub_/apply/")({
  component: RouteComponent,
});
