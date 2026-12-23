import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const VisionDuoAcceptPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/VisionDuoAcceptPage")));

function RouteComponent() {
  return (
    <VisionDuoAcceptPage />
  );
}

export const Route = createFileRoute("/_crm/vision/duo/accept/$token/")({
  component: RouteComponent,
});
