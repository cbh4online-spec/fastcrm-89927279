import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const VisionPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/VisionPage")));

function RouteComponent() {
  return (
    <VisionPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/metodo-vision/")({
  component: RouteComponent,
});
